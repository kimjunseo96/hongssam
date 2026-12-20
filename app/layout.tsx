import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "홍쌤 수학 | 한 아이의 속도에 맞추는 수학",
  description:
    "초·중·고 수학 지도 30년, 홍효진 원장이 직접 가르치는 홍쌤 수학. 진단평가로 출발점을 찾고 학생별 맞춤 커리큘럼으로 지도합니다. 전주 에코시티 데시앙 14블럭 상가 1층.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@500;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
