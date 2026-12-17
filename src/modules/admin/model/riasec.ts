export const riasecCodes = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
export const riasecLabels: Record<(typeof riasecCodes)[number], string> = {
  R: 'Thực tế',
  I: 'Nghiên cứu',
  A: 'Nghệ thuật',
  S: 'Xã hội',
  E: 'Quản lý',
  C: 'Nghiệp vụ',
};
