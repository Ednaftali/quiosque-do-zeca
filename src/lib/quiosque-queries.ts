import { queryOptions } from "@tanstack/react-query";

import { fetchBootstrap } from "./quiosque-data";

export const quiosqueQueryKey = ["quiosque"] as const;

export function quiosqueQueryOptions() {
  return queryOptions({
    queryKey: quiosqueQueryKey,
    queryFn: fetchBootstrap,
  });
}
