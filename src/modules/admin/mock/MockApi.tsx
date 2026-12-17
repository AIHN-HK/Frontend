import { useState } from 'react';
import type { ReactNode } from 'react';
import { ApiContext, useHttpClient } from '@/shared/api/api-context';
import { createMockClient } from './mock-client';

export default function MockApi({ children }: { children: ReactNode }) {
  const real = useHttpClient();
  const [client] = useState(() => createMockClient(real));
  return (
    <ApiContext.Provider value={client}>
      <p className="adm-mock" role="note">
        Đang dùng dữ liệu giả cho kho tài liệu và tình trạng dịch vụ.
      </p>
      {children}
    </ApiContext.Provider>
  );
}
