import { useMutation } from "@tanstack/react-query";

type Access = { key: string; isCurrent: () => boolean };
export function useProfileMutation<T = void, R = unknown>(
  scope: Access,
  allowed: boolean,
  config: {
    mutationFn: (data: T) => Promise<R>;
    onSuccess: () => void;
    onError: (err: Error) => void;
  },
) {
  function check() {
    if (!allowed || !scope.isCurrent())
      throw new DOMException("Profile action unavailable", "AbortError");
  }
  const mutation = useMutation({
    mutationKey: ["contacts-module", "profile-write", scope.key],
    mutationFn: async (data: T) => {
      check();
      const result = await config.mutationFn(data);
      check();
      return result;
    },
    onSuccess: () => {
      if (scope.isCurrent()) config.onSuccess();
    },
    onError: (error: Error) => {
      if (error.name !== "AbortError" && scope.isCurrent() && allowed) config.onError(error);
    },
  });
  return {
    isPending: mutation.isPending,
    mutateAsync: async (data: T) => {
      check();
      return mutation.mutateAsync(data);
    },
  };
}
