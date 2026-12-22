'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Rocket } from 'lucide-react';
import { Button, SearchInput } from '@/components/ui';

/** Ô tìm kiếm & CTA trong Hero trang chủ — chuyển hướng sang danh sách việc làm (T09). */
export function HomeSearch() {
  const router = useRouter();
  const [keyword, setKeyword] = useState('');

  function go(value: string) {
    const params = new URLSearchParams();
    if (value.trim()) params.set('keyword', value.trim());
    const query = params.toString();
    router.push(query ? `/jobs?${query}` : '/jobs');
  }

  return (
    <>
      <div className="w-full max-w-2xl">
        <SearchInput
          placeholder="Nhập vị trí, kỹ năng hoặc tên doanh nghiệp..."
          aria-label="Tìm kiếm việc làm"
          value={keyword}
          onValueChange={setKeyword}
          onSearch={go}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          size="lg"
          rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
          onClick={() => go(keyword)}
        >
          Tìm việc ngay
        </Button>
        <Button
          variant="secondary"
          size="lg"
          leftIcon={<Rocket className="h-4 w-4" aria-hidden="true" />}
          onClick={() => router.push('/register')}
        >
          Đăng tin tuyển dụng
        </Button>
      </div>
    </>
  );
}

/** Khối CTA cuối trang chủ dành cho doanh nghiệp. */
export function HomeCta() {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button size="lg" onClick={() => router.push('/register')}>
        Đăng ký doanh nghiệp
      </Button>
      <Button variant="secondary" size="lg" onClick={() => router.push('/jobs')}>
        Khám phá việc làm
      </Button>
    </div>
  );
}
