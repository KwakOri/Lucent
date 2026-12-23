/**
 * Auth API Hooks
 *
 * 인증 관련 React Query hooks
 */

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  LoginRequest,
  SignUpRequest,
} from '@/types';
import { useRouter } from 'next/navigation';
import { AuthAPI } from '@/lib/client/api/auth.api';
import { createClient } from '@/utils/supabase/client';
import { queryKeys } from './query-keys';

/**
 * 현재 세션 조회 Hook
 *
 * 실시간 세션 변경 감지는 app/providers.tsx에서 전역적으로 처리됨
 * 보안: getUser()를 통해 인증된 user 정보만 반환
 *
 * @example
 * const { user, isLoading, isAuthenticated } = useSession();
 */
export function useSession() {
  const query = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: async () => {
      try {
        const result = await AuthAPI.getSession();

        // API 응답 구조: { status: 'success', data: { user } | null }
        if (!result.data || !result.data.user) {
          return null;
        }

        return result.data;
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 1000 * 60 * 5, // 5분 (세션 데이터는 자주 변경되지 않음)
    gcTime: 1000 * 60 * 10, // 10분 (캐시 유지)
    refetchOnMount: false, // 마운트 시 refetch 방지
    refetchOnWindowFocus: false, // 윈도우 포커스 시 refetch 방지
    refetchOnReconnect: false, // 재연결 시 refetch 방지
  });

  return {
    user: query.data?.user ?? null,
    isAdmin: query.data?.isAdmin ?? false,
    isLoading: query.isLoading,
    isAuthenticated: !!query.data?.user,
    refetch: query.refetch,
  };
}

/**
 * 로그인 Hook
 *
 * @example
 * const { mutate: login, isPending } = useLogin();
 * login({ email: 'user@example.com', password: 'password' });
 */
export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      const result = await AuthAPI.login(credentials);
      const session = result.data.session;

      if (!session?.accessToken || !session?.refreshToken) {
        throw new Error('로그인 세션이 올바르지 않습니다');
      }

      const supabase = createClient();
      const { error } = await supabase.auth.setSession({
        access_token: session.accessToken,
        refresh_token: session.refreshToken,
      });

      if (error) {
        throw new Error(error.message || '세션 저장에 실패했습니다');
      }

      return result.data;
    },
    onSuccess: () => {
      // 세션 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.v2Checkout.cart() });
      // 메인 페이지로 리다이렉트
      router.push('/');
      router.refresh();
    },
  });
}

/**
 * 회원가입 Hook
 *
 * @example
 * const { mutate: signup, isPending } = useSignup();
 * signup({ email: 'user@example.com', password: 'password', name: '홍길동' });
 */
export function useSignup() {
  const router = useRouter();

  return useMutation({
    mutationFn: async (userData: SignUpRequest) => {
      const result = await AuthAPI.sendVerification({
        email: userData.email,
        password: userData.password,
      });
      return result.data;
    },
    onSuccess: (_, variables) => {
      router.push(`/signup/verify-email?email=${encodeURIComponent(variables.email)}`);
    },
  });
}

/**
 * 로그아웃 Hook
 *
 * @example
 * const { mutate: logout } = useLogout();
 * logout();
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async () => {
      try {
        await AuthAPI.logout();
      } finally {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
      queryClient.removeQueries({ queryKey: queryKeys.v2Checkout.all });
      queryClient.removeQueries({ queryKey: ['cart'] });
      // 로그인 페이지로 리다이렉트
      router.push('/login');
      router.refresh();
    },
  });
}

/**
 * 회원 탈퇴 Hook
 *
 * 성공하면 로컬 세션을 지우고 캐시를 비운 뒤 홈으로 이동한다.
 */
export function useWithdrawAccount() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async () => {
      const result = await AuthAPI.withdraw();
      return result.data;
    },
    onSuccess: async () => {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: 'local' });
      queryClient.clear();
      router.push('/');
      router.refresh();
    },
  });
}

/**
 * 이메일 인증 코드 발송 Hook (회원가입용)
 *
 * @example
 * const { mutate: sendVerification } = useSendVerification();
 * sendVerification({ email: 'user@example.com', password: 'password123' });
 */
export function useSendVerification() {
  return useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const result = await AuthAPI.sendVerification(data);
      return result.data;
    },
  });
}

/**
 * 6자리 코드 검증 Hook
 *
 * @example
 * const { mutate: verifyCode } = useVerifyCode();
 * verifyCode({ email: 'user@example.com', code: '123456' });
 */
export function useVerifyCode() {
  return useMutation({
    mutationFn: async (data: { email: string; code: string }) => {
      const result = await AuthAPI.verifyCode(data);
      return result.data;
    },
  });
}

/**
 * 검증 토큰으로 회원가입 Hook (자동 로그인)
 *
 * @example
 * const { mutate: signupWithToken } = useSignupWithToken();
 * signupWithToken({ email: 'user@example.com', verificationToken: 'token-xxx' });
 */
export function useSignupWithToken() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: { email: string; verificationToken: string }) => {
      const result = await AuthAPI.signUpWithToken(data);
      const session = result.data?.session;

      if (session?.access_token && session?.refresh_token) {
        const supabase = createClient();
        const { error } = await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });

        if (error) {
          throw new Error(error.message || '세션 저장에 실패했습니다');
        }
      }

      return result.data;
    },
    onSuccess: () => {
      // 세션 캐시 무효화 (자동 로그인되었으므로)
      queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
      // Welcome 페이지로 리다이렉트
      router.push('/welcome');
      router.refresh();
    },
  });
}

/**
 * 비밀번호 재설정 요청 Hook
 *
 * @example
 * const { mutate: resetPassword } = useResetPassword();
 * resetPassword({ email: 'user@example.com' });
 */
export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      return AuthAPI.requestPasswordReset({ email });
    },
  });
}
