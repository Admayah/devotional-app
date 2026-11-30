import { useQuery } from "@tanstack/react-query";
import { reader, type TodayResponse } from "../lib/api.js";

export function useToday() {
  return useQuery<TodayResponse, Error>({
    queryKey: ["today"],
    queryFn: () => reader.today(),
    staleTime: 60_000,
    retry: (count, err) => {
      if ("status" in err && (err as { status: number }).status === 401) return false;
      return count < 2;
    },
  });
}
