/* 홍쌤 수학 공식 홈페이지 메인 */
import { createClient } from "@supabase/supabase-js";

// 공지는 1분마다 새로 불러온다
export const revalidate = 60;

type Notice = { id: string; title: string; body: string; published_at: string };

/** 원장이 '홈페이지에도 공개'로 올린 공지만 가져온다 (로그인 없이 볼 수 있는 공지) */
async function getPublicNotices(): Promise<Notice[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const sb = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await sb.from("announcements").select("id, title, body, published_at")
      .eq("is_public", true).order("published_at", { ascending: false }).limit(5);
    return (data as Notice[]) ?? [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const notices = await getPublicNotices();
  return (
<div style={{background: '#F8F6EF', color: '#2F4F3E', fontFamily: "'Noto Sans KR', sans-serif", fontSize: '16px', lineHeight: '1.7', minHeight: '100vh'}}>

<header style={{borderBottom: '1px solid #E2DED1', background: '#F8F6EF'}}>
<div style={{maxWidth: '1160px', margin: '0 auto', padding: '16px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px 32px'}}>
<a href="#top" style={{textDecoration: 'none', display: 'flex', alignItems: 'baseline', gap: '8px'}}><span style={{fontFamily: "'Noto Serif KR', serif", fontWeight: '700', fontSize: '24px', color: '#2F4F3E'}}>홍쌤</span><span style={{fontSize: '14px', color: '#55665C'}}>수학 전문</span></a>
<nav aria-label="주 메뉴" style={{display: 'flex', flexWrap: 'wrap', gap: '4px 24px', fontSize: '15px'}}>
<a href="#about" style={{textDecoration: 'none', padding: '10px 0'}}>학원 소개</a>
<a href="#courses" style={{textDecoration: 'none', padding: '10px 0'}}>교육과정</a>
<a href="#care" style={{textDecoration: 'none', padding: '10px 0'}}>학습관리</a>
<a href="#news" style={{textDecoration: 'none', padding: '10px 0'}}>공지사항</a>
<a href="#fees" style={{textDecoration: 'none', padding: '10px 0'}}>교습비</a>
<a href="#visit" style={{textDecoration: 'none', padding: '10px 0'}}>오시는 길</a>
</nav>
<div style={{display: 'flex', gap: '12px', alignItems: 'center'}}>
<a href="/login" style={{textDecoration: 'none', fontSize: '15px', padding: '10px 4px', color: '#55665C'}}>로그인</a>
<a href="#consult" style={{textDecoration: 'none', background: '#2F4F3E', color: '#F8F6EF', fontSize: '15px', fontWeight: '500', padding: '11px 20px', borderRadius: '8px'}}>상담 신청</a>
</div>
</div>
</header>

<section id="top" style={{maxWidth: '1160px', margin: '0 auto', padding: '72px 24px 80px', display: 'flex', flexWrap: 'wrap', gap: '48px', alignItems: 'center'}}>
<div style={{flex: '1 1 520px', minWidth: '0'}}>
<p style={{margin: '0 0 20px', fontSize: '14px', fontWeight: '500', color: '#8A5E36', letterSpacing: '0.02em'}}>초·중·고 수학 전문</p>
<h1 style={{margin: '0 0 20px', fontFamily: "'Noto Serif KR', serif", fontWeight: '700', fontSize: 'clamp(32px, 6vw, 48px)', lineHeight: '1.35', color: '#2F4F3E'}}>한 아이의 속도에 맞추는<br />수학</h1>
<p style={{margin: '0 0 36px', fontSize: '18px', color: '#55665C'}}>30년간 초·중·고 수학 지도</p>
<div style={{display: 'flex', flexWrap: 'wrap', gap: '12px'}}>
<a href="#consult" style={{textDecoration: 'none', background: '#2F4F3E', color: '#F8F6EF', fontWeight: '500', padding: '14px 26px', borderRadius: '8px'}}>진단평가·상담 신청</a>
<a href="#courses" style={{textDecoration: 'none', border: '1px solid #2F4F3E', color: '#2F4F3E', fontWeight: '500', padding: '13px 26px', borderRadius: '8px'}}>교육과정 보기</a>
</div>
</div>
<div style={{flex: '1 1 360px', minWidth: '0', display: 'flex', justifyContent: 'center'}}>
<ul aria-label="홍쌤의 약속" style={{listStyle: 'none', margin: '0', padding: '8px 28px', width: '100%', maxWidth: '400px', boxSizing: 'border-box', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '20px', boxShadow: '0 12px 32px rgba(47, 79, 62, 0.08)'}}>
<li style={{display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '22px 0', borderBottom: '1px solid #EEEBE1'}}>
<span style={{flex: 'none', width: '40px', height: '40px', borderRadius: '50%', background: '#E3EBE5', color: '#2F4F3E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Noto Serif KR', serif", fontWeight: '700'}}>01</span>
<span><span style={{display: 'block', fontSize: '18px', fontWeight: '700', color: '#2F4F3E'}}>학생별 맞춤 진도</span><span style={{display: 'block', fontSize: '15px', color: '#55665C'}}>진단평가로 출발점을 찾고, 그 아이에게 맞는 커리큘럼으로 가르칩니다</span></span>
</li>
<li style={{display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '22px 0', borderBottom: '1px solid #EEEBE1'}}>
<span style={{flex: 'none', width: '40px', height: '40px', borderRadius: '50%', background: '#E3EBE5', color: '#2F4F3E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Noto Serif KR', serif", fontWeight: '700'}}>02</span>
<span><span style={{display: 'block', fontSize: '18px', fontWeight: '700', color: '#2F4F3E'}}>초·중·고 수학 지도 30년</span><span style={{display: 'block', fontSize: '15px', color: '#55665C'}}>초등부터 고등까지 원장이 직접 가르칩니다</span></span>
</li>
<li style={{display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '22px 0'}}>
<span style={{flex: 'none', width: '40px', height: '40px', borderRadius: '50%', background: '#E3EBE5', color: '#2F4F3E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Noto Serif KR', serif", fontWeight: '700'}}>03</span>
<span><span style={{display: 'block', fontSize: '18px', fontWeight: '700', color: '#2F4F3E'}}>매달 학습보고서</span><span style={{display: 'block', fontSize: '15px', color: '#55665C'}}>수업 기록을 원장이 검토해 학부모님께 보내 드립니다</span></span>
</li>
</ul>
</div>
</section>

<section id="about" style={{background: '#FFFFFF', borderTop: '1px solid #E2DED1', borderBottom: '1px solid #E2DED1'}}>
<div style={{maxWidth: '1160px', margin: '0 auto', padding: '80px 24px', display: 'flex', flexWrap: 'wrap', gap: '48px'}}>
<div style={{flex: '1 1 320px', minWidth: '0'}}>
<p style={{margin: '0 0 12px', fontSize: '14px', fontWeight: '500', color: '#8A5E36'}}>원장 인사말</p>
<h2 style={{margin: '0 0 28px', fontFamily: "'Noto Serif KR', serif", fontSize: 'clamp(24px, 4.5vw, 32px)', lineHeight: '1.4', fontWeight: '700'}}>아이의 오늘과 내일을<br />함께 만들어 갑니다</h2>
<figure style={{margin: '0', display: 'flex', gap: '16px', alignItems: 'flex-end'}}>
<img src="/director.jpg" alt="홍효진 원장 사진" style={{display: 'block', width: '150px', aspectRatio: '4 / 5', objectFit: 'cover', objectPosition: 'center 15%', borderRadius: '12px', border: '1px solid #E2DED1', background: '#ECE8DB'}} />
<figcaption style={{display: 'flex', flexDirection: 'column', gap: '2px', paddingBottom: '4px'}}><span style={{fontSize: '13px', color: '#8A5E36', fontWeight: '500'}}>원장</span><span style={{fontFamily: "'Noto Serif KR', serif", fontSize: '20px', fontWeight: '700', color: '#2F4F3E'}}>홍효진</span><span style={{fontSize: '14px', color: '#55665C', lineHeight: '1.5'}}>초·중·고 수학 지도 30년</span></figcaption>
</figure>
</div>
<div style={{flex: '2 1 480px', minWidth: '0', fontSize: '17px', color: '#3E5246'}}>
<p style={{margin: '0 0 16px'}}>30년 동안 초등학생부터 고등학생까지 수학을 가르치며, 많은 아이들이 자라는 모습을 곁에서 지켜봤습니다. 오래 가르치며 알게 된 것은, 같은 문제를 틀려도 그 이유는 학생마다 다르다는 점, 그리고 한 문제를 끝까지 풀어낸 경험이 아이를 생각보다 멀리 데려간다는 점입니다.</p>
<p style={{margin: '0 0 16px'}}>수학은 정답을 맞히는 과목이기 전에, 모르는 것 앞에서 멈추지 않고 스스로 길을 찾아가는 연습입니다. 오늘 막힌 문제를 포기하지 않고 풀어 본 아이는, 앞으로 만날 더 큰 문제 앞에서도 한 걸음을 내디딜 수 있습니다.</p>
<p style={{margin: '0 0 16px'}}>그래서 홍쌤은 점수만 보지 않겠습니다. 아이가 무엇을 좋아하고 어디로 나아가고 싶은지 함께 고민하며, 그 길에 필요한 힘을 한 단계씩 길러 가겠습니다. 정확히 진단하고, 그 아이에게 맞는 커리큘럼으로 가르치며, 매 수업의 기록을 학부모님과 나누겠습니다.</p>
<p style={{margin: '0 0 24px'}}>아이의 오늘과 내일을, 학부모님과 함께 만들어 가겠습니다.</p>
<p style={{margin: '0 0 24px', fontFamily: "'Noto Serif KR', serif", fontSize: '17px', color: '#2F4F3E', textAlign: 'right'}}>홍쌤 수학 원장 홍효진 드림</p>
</div>
</div>
<div style={{maxWidth: '1160px', margin: '0 auto', padding: '0 24px 80px', display: 'flex', flexWrap: 'wrap', gap: '20px'}}>
<div style={{flex: '1 1 280px', minWidth: '0', borderTop: '2px solid #2F4F3E', paddingTop: '20px'}}>
<p style={{margin: '0 0 4px', fontFamily: "'Noto Serif KR', serif", fontSize: '28px', color: '#A9774A'}}>01</p>
<h3 style={{margin: '0 0 8px', fontSize: '20px', fontWeight: '700'}}>정확한 진단</h3>
<p style={{margin: '0', color: '#55665C'}}>입학 전 진단평가로 단원별로 어디서 막혔는지부터 찾습니다.</p>
</div>
<div style={{flex: '1 1 280px', minWidth: '0', borderTop: '2px solid #2F4F3E', paddingTop: '20px'}}>
<p style={{margin: '0 0 4px', fontFamily: "'Noto Serif KR', serif", fontSize: '28px', color: '#A9774A'}}>02</p>
<h3 style={{margin: '0 0 8px', fontSize: '20px', fontWeight: '700'}}>학생에게 맞춘 수업</h3>
<p style={{margin: '0', color: '#55665C'}}>소수 그룹반과 개별 진도 수업 중 학생에게 맞는 방식으로 지도합니다.</p>
</div>
<div style={{flex: '1 1 280px', minWidth: '0', borderTop: '2px solid #2F4F3E', paddingTop: '20px'}}>
<p style={{margin: '0 0 4px', fontFamily: "'Noto Serif KR', serif", fontSize: '28px', color: '#A9774A'}}>03</p>
<h3 style={{margin: '0 0 8px', fontSize: '20px', fontWeight: '700'}}>기록과 소통</h3>
<p style={{margin: '0', color: '#55665C'}}>매 수업을 기록하고, 매달 원장이 검토한 학습보고서를 보내 드립니다.</p>
</div>
</div>
</section>

<section id="courses" style={{maxWidth: '1160px', margin: '0 auto', padding: '88px 24px'}}>
<p style={{margin: '0 0 12px', fontSize: '14px', fontWeight: '500', color: '#8A5E36'}}>교육과정</p>
<h2 style={{margin: '0 0 40px', fontFamily: "'Noto Serif KR', serif", fontSize: 'clamp(24px, 4.5vw, 32px)', fontWeight: '700'}}>학년마다 다른 목표, 하나로 이어지는 과정</h2>
<div style={{display: 'flex', flexWrap: 'wrap', gap: '20px'}}>
<article style={{flex: '1 1 300px', minWidth: '0', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '16px', padding: '28px'}}>
<h3 style={{margin: '0 0 4px', fontSize: '22px', fontWeight: '700'}}>초등부</h3>
<p style={{margin: '0 0 20px', color: '#55665C', fontSize: '15px'}}>개념 이해와 학습 습관</p>
<p style={{margin: '0 0 6px', fontWeight: '500'}}>수학</p>
<p style={{margin: '0', color: '#3E5246', fontSize: '15px'}}>기초 개념 · 연산 정확도 · 사고력과 문제해결</p>
</article>
<article style={{flex: '1 1 300px', minWidth: '0', background: '#2F4F3E', color: '#F8F6EF', borderRadius: '16px', padding: '28px'}}>
<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap'}}>
<h3 style={{margin: '0 0 4px', fontSize: '22px', fontWeight: '700'}}>중등부</h3>
<span style={{fontSize: '13px', background: '#F8F6EF', color: '#2F4F3E', padding: '2px 10px', borderRadius: '999px', fontWeight: '500'}}>중점 과정</span>
</div>
<p style={{margin: '0 0 20px', color: '#D7DFD9', fontSize: '15px'}}>개념 심화와 학교 내신 대비</p>
<p style={{margin: '0 0 6px', fontWeight: '500'}}>수학</p>
<p style={{margin: '0', color: '#E6ECE8', fontSize: '15px'}}>개념 심화 · 유형별 문제풀이 · 학교별 시험 대비와 오답 관리</p>
</article>
<article style={{flex: '1 1 300px', minWidth: '0', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '16px', padding: '28px'}}>
<h3 style={{margin: '0 0 4px', fontSize: '22px', fontWeight: '700'}}>고등부</h3>
<p style={{margin: '0 0 20px', color: '#55665C', fontSize: '15px'}}>내신과 수능을 함께</p>
<p style={{margin: '0 0 6px', fontWeight: '500'}}>수학</p>
<p style={{margin: '0', color: '#3E5246', fontSize: '15px'}}>공통수학1·2 · 대수 · 미적분Ⅰ · 확률과 통계 · 모의고사 대비</p>
</article>
</div>
<div style={{marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '20px'}}>
<div style={{flex: '1 1 400px', minWidth: '0', border: '1px solid #E2DED1', borderRadius: '16px', padding: '24px 28px'}}>
<h3 style={{margin: '0 0 6px', fontSize: '18px', fontWeight: '700'}}>소수 그룹반</h3>
<p style={{margin: '0', color: '#55665C', fontSize: '15px'}}>비슷한 수준의 소수 인원이 함께 개념을 배우고 문제를 풉니다.</p>
</div>
<div style={{flex: '1 1 400px', minWidth: '0', border: '1px solid #E2DED1', borderRadius: '16px', padding: '24px 28px'}}>
<h3 style={{margin: '0 0 6px', fontSize: '18px', fontWeight: '700'}}>개별 진도 수업</h3>
<p style={{margin: '0', color: '#55665C', fontSize: '15px'}}>학생마다 교재와 단원을 따로 정해 자기 속도로 나아갑니다.</p>
</div>
</div>
</section>

<section id="care" style={{background: '#ECE8DB'}}>
<div style={{maxWidth: '1160px', margin: '0 auto', padding: '88px 24px', display: 'flex', flexWrap: 'wrap', gap: '48px', alignItems: 'flex-start'}}>
<div style={{flex: '1 1 440px', minWidth: '0'}}>
<p style={{margin: '0 0 12px', fontSize: '14px', fontWeight: '500', color: '#8A5E36'}}>학습관리</p>
<h2 style={{margin: '0 0 32px', fontFamily: "'Noto Serif KR', serif", fontSize: 'clamp(24px, 4.5vw, 32px)', lineHeight: '1.4', fontWeight: '700'}}>수업은 학원에서,<br />기록은 학부모님 휴대폰에서</h2>
<ol style={{margin: '0', padding: '0', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '20px'}}>
<li style={{display: 'flex', gap: '16px'}}><span style={{flex: 'none', width: '36px', height: '36px', borderRadius: '50%', background: '#2F4F3E', color: '#F8F6EF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '500'}}>1</span><div><p style={{margin: '0', fontWeight: '700'}}>진단평가</p><p style={{margin: '0', color: '#55665C', fontSize: '15px'}}>단원별 이해도를 확인하고 진단 리포트로 설명드립니다.</p></div></li>
<li style={{display: 'flex', gap: '16px'}}><span style={{flex: 'none', width: '36px', height: '36px', borderRadius: '50%', background: '#2F4F3E', color: '#F8F6EF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '500'}}>2</span><div><p style={{margin: '0', fontWeight: '700'}}>맞춤 수업</p><p style={{margin: '0', color: '#55665C', fontSize: '15px'}}>진단 결과에 맞춰 교재, 단원, 수업 방식을 정합니다.</p></div></li>
<li style={{display: 'flex', gap: '16px'}}><span style={{flex: 'none', width: '36px', height: '36px', borderRadius: '50%', background: '#2F4F3E', color: '#F8F6EF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '500'}}>3</span><div><p style={{margin: '0', fontWeight: '700'}}>매 수업 기록</p><p style={{margin: '0', color: '#55665C', fontSize: '15px'}}>출결, 진도, 과제, 평가, 오답 유형을 수업마다 남깁니다.</p></div></li>
<li style={{display: 'flex', gap: '16px'}}><span style={{flex: 'none', width: '36px', height: '36px', borderRadius: '50%', background: '#2F4F3E', color: '#F8F6EF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '500'}}>4</span><div><p style={{margin: '0', fontWeight: '700'}}>월간 학습보고서</p><p style={{margin: '0', color: '#55665C', fontSize: '15px'}}>원장이 검토하고 승인한 보고서를 매달 초 보내 드립니다.</p></div></li>
</ol>
</div>
<div style={{flex: '1 1 400px', minWidth: '0', background: '#FFFFFF', border: '1px solid #D9D4C4', borderRadius: '16px', padding: '28px', boxSizing: 'border-box'}}>
<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '20px'}}>
<p style={{margin: '0', fontWeight: '700'}}>월간 학습보고서 예시</p>
<span style={{fontSize: '13px', fontWeight: '500', color: '#8A5E36', border: '1px solid #C9A47E', padding: '2px 10px', borderRadius: '999px'}}>샘플 · 가상 학생</span>
</div>
<p style={{margin: '0 0 16px', color: '#55665C', fontSize: '15px'}}>중2 · 수학 · 2027년 3월</p>
<div style={{display: 'flex', gap: '12px', marginBottom: '20px'}}>
<div style={{flex: '1', background: '#F8F6EF', borderRadius: '10px', padding: '14px'}}><p style={{margin: '0', fontSize: '13px', color: '#55665C'}}>출석</p><p style={{margin: '0', fontSize: '22px', fontWeight: '700'}}>12 / 12</p></div>
<div style={{flex: '1', background: '#F8F6EF', borderRadius: '10px', padding: '14px'}}><p style={{margin: '0', fontSize: '13px', color: '#55665C'}}>과제 완료</p><p style={{margin: '0', fontSize: '22px', fontWeight: '700'}}>10 / 11</p></div>
<div style={{flex: '1', background: '#F8F6EF', borderRadius: '10px', padding: '14px'}}><p style={{margin: '0', fontSize: '13px', color: '#55665C'}}>단원평가</p><p style={{margin: '0', fontSize: '22px', fontWeight: '700'}}>84점</p></div>
</div>
<p style={{margin: '0 0 4px', fontWeight: '500', fontSize: '15px'}}>잘하고 있는 부분</p>
<p style={{margin: '0 0 14px', color: '#3E5246', fontSize: '15px'}}>연립방정식 개념을 스스로 설명할 수 있게 되었습니다.</p>
<p style={{margin: '0 0 4px', fontWeight: '500', fontSize: '15px'}}>보완이 필요한 부분</p>
<p style={{margin: '0 0 14px', color: '#3E5246', fontSize: '15px'}}>오답 5건 중 3건이 계산 실수입니다. 검산 습관을 연습합니다.</p>
<p style={{margin: '0', fontSize: '13px', color: '#55665C', borderTop: '1px solid #E2DED1', paddingTop: '12px'}}>원장 검토·승인 후 발송 · 학부모 전용 페이지에서 언제든 다시 볼 수 있습니다</p>
</div>
</div>
</section>

<section style={{maxWidth: '1160px', margin: '0 auto', padding: '88px 24px 40px'}}>
<p style={{margin: '0 0 12px', fontSize: '14px', fontWeight: '500', color: '#8A5E36'}}>입학 절차</p>
<h2 style={{margin: '0 0 32px', fontFamily: "'Noto Serif KR', serif", fontSize: 'clamp(24px, 4.5vw, 32px)', fontWeight: '700'}}>처음 오시는 학부모님께</h2>
<div style={{display: 'flex', flexWrap: 'wrap', gap: '16px'}}>
<div style={{flex: '1 1 220px', minWidth: '0', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '12px', padding: '20px 22px'}}><p style={{margin: '0 0 4px', fontSize: '13px', color: '#8A5E36', fontWeight: '500'}}>STEP 1</p><p style={{margin: '0 0 4px', fontWeight: '700'}}>상담 신청</p><p style={{margin: '0', fontSize: '15px', color: '#55665C'}}>문자나 전화로 학년과 궁금한 점을 남겨 주시면 원장이 직접 연락드립니다.</p></div>
<div style={{flex: '1 1 220px', minWidth: '0', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '12px', padding: '20px 22px'}}><p style={{margin: '0 0 4px', fontSize: '13px', color: '#8A5E36', fontWeight: '500'}}>STEP 2</p><p style={{margin: '0 0 4px', fontWeight: '700'}}>진단평가</p><p style={{margin: '0', fontSize: '15px', color: '#55665C'}}>학년과 진도에 맞춘 짧은 평가를 봅니다.</p></div>
<div style={{flex: '1 1 220px', minWidth: '0', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '12px', padding: '20px 22px'}}><p style={{margin: '0 0 4px', fontSize: '13px', color: '#8A5E36', fontWeight: '500'}}>STEP 3</p><p style={{margin: '0 0 4px', fontWeight: '700'}}>결과 상담·반 배정</p><p style={{margin: '0', fontSize: '15px', color: '#55665C'}}>진단 리포트로 지도 방향을 설명드립니다.</p></div>
<div style={{flex: '1 1 220px', minWidth: '0', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '12px', padding: '20px 22px'}}><p style={{margin: '0 0 4px', fontSize: '13px', color: '#8A5E36', fontWeight: '500'}}>STEP 4</p><p style={{margin: '0 0 4px', fontWeight: '700'}}>수업 시작</p><p style={{margin: '0', fontSize: '15px', color: '#55665C'}}>학부모 전용 페이지 계정을 함께 안내드립니다.</p></div>
</div>
</section>

<section id="fees" style={{maxWidth: '1160px', margin: '0 auto', padding: '48px 24px 40px'}}>
<p style={{margin: '0 0 12px', fontSize: '14px', fontWeight: '500', color: '#8A5E36'}}>교습비 안내</p>
<h2 style={{margin: '0 0 8px', fontFamily: "'Noto Serif KR', serif", fontSize: 'clamp(24px, 4.5vw, 32px)', fontWeight: '700'}}>교육청에 등록한 금액 그대로 안내합니다</h2>
<p style={{margin: '0 0 24px', color: '#55665C'}}>상담 전에도 확인하실 수 있도록 과정별 교습비와 반환 기준을 공개합니다. 학원 입구에도 같은 내용을 게시합니다.</p>
<div style={{overflowX: 'auto', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '16px'}}>
<table style={{width: '100%', minWidth: '560px', borderCollapse: 'collapse', fontSize: '16px'}}>
<thead><tr style={{textAlign: 'left', background: '#ECE8DB'}}><th style={{padding: '14px 20px', fontWeight: '700'}}>과정</th><th style={{padding: '14px 20px', fontWeight: '700'}}>수업 시간</th><th style={{padding: '14px 20px', fontWeight: '700'}}>월 교습비</th></tr></thead>
<tbody>
<tr><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1'}}>초등부 수학</td><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1', color: '#55665C'}}>상담 시 안내</td><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1', color: '#55665C'}}>교육청 등록 후 게시</td></tr>
<tr><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1'}}>중등부 수학</td><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1', color: '#55665C'}}>상담 시 안내</td><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1', color: '#55665C'}}>교육청 등록 후 게시</td></tr>
<tr><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1'}}>고등부 수학</td><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1', color: '#55665C'}}>상담 시 안내</td><td style={{padding: '14px 20px', borderTop: '1px solid #E2DED1', color: '#55665C'}}>교육청 등록 후 게시</td></tr>
</tbody>
</table>
</div>
<div style={{marginTop: '14px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px 24px', fontSize: '15px'}}>
<p style={{margin: '0', color: '#55665C'}}>교재비 등 기타경비도 교육청 등록 후 함께 게시합니다 · 수업 방식(소수 그룹반·개별 진도)과 횟수는 상담 때 함께 정합니다</p>
<a href="#refund" style={{fontWeight: '500', padding: '4px 0'}}>교습비 반환 기준 보기</a>
</div>
</section>

<section id="refund" style={{maxWidth: '1160px', margin: '0 auto', padding: '8px 24px 40px'}}>
<div style={{background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '16px', padding: '28px 32px'}}>
<h3 style={{margin: '0 0 6px', fontSize: '20px', fontWeight: '700'}}>교습비 반환 기준</h3>
<p style={{margin: '0 0 18px', fontSize: '15px', color: '#55665C'}}>학원법 시행령 별표 4에 따릅니다. 그만두시겠다고 알려주신 날부터 5일 이내에 돌려드립니다.</p>
<table style={{width: '100%', borderCollapse: 'collapse', fontSize: '15px'}}>
<thead><tr style={{textAlign: 'left', color: '#55665C'}}><th style={{padding: '0 20px 10px', fontWeight: '500'}}>그만두는 시점 (교습기간 1개월 이내)</th><th style={{padding: '0 20px 10px', fontWeight: '500'}}>돌려드리는 금액</th></tr></thead>
<tbody>
<tr><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>수업 시작 전</td><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>낸 교습비 전액</td></tr>
<tr><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>총 수업시간의 1/3이 지나기 전</td><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>낸 교습비의 2/3</td></tr>
<tr><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>1/3이 지난 뒤 ~ 1/2이 지나기 전</td><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>낸 교습비의 1/2</td></tr>
<tr><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>1/2이 지난 뒤</td><td style={{padding: '12px 20px', borderTop: '1px solid #E2DED1'}}>반환하지 않음</td></tr>
</tbody>
</table>
<p style={{margin: '16px 0 0', fontSize: '14px', color: '#55665C'}}>여러 달 치를 한 번에 내신 경우: 그만두는 달은 위 기준으로, 아직 시작하지 않은 달은 전액 돌려드립니다. 학원 사정으로 수업을 할 수 없게 되면 남은 기간을 날짜로 나누어 돌려드립니다.</p>
</div>
</section>

<section id="news" style={{maxWidth: '1160px', margin: '0 auto', padding: '48px 24px 40px'}}>
<p style={{margin: '0 0 12px', fontSize: '14px', fontWeight: 500, color: '#8A5E36'}}>공지사항</p>
<h2 style={{margin: '0 0 20px', fontFamily: "'Noto Serif KR', serif", fontSize: 'clamp(24px, 4.5vw, 32px)', fontWeight: 700}}>홍쌤 수학 소식</h2>
<ul style={{margin: 0, padding: 0, listStyle: 'none', borderTop: '1px solid #2F4F3E'}}>
{notices.map((n) => (
<li key={n.id} style={{borderBottom: '1px solid #E2DED1'}}>
<details style={{padding: '16px 0'}}>
<summary style={{display: 'flex', justifyContent: 'space-between', gap: '16px', cursor: 'pointer', listStyle: 'none'}}><span style={{fontWeight: 500}}>{n.title}</span><span style={{color: '#55665C', fontSize: '15px', flex: 'none'}}>{n.published_at.slice(0, 10).replaceAll('-', '.')}</span></summary>
<p style={{margin: '12px 0 0', color: '#3E5246', fontSize: '15px', whiteSpace: 'pre-wrap'}}>{n.body}</p>
</details>
</li>
))}
{notices.length === 0 && <li style={{padding: '20px 0', color: '#55665C', borderBottom: '1px solid #E2DED1'}}>새 소식이 올라오면 이곳에 안내해 드립니다.</li>}
</ul>
</section>

<section id="consult" style={{maxWidth: '1160px', margin: '0 auto', padding: '48px 24px 88px', display: 'flex', flexWrap: 'wrap', gap: '32px'}}>
<div id="visit" style={{flex: '1 1 360px', minWidth: '0'}}>
<p style={{margin: '0 0 12px', fontSize: '14px', fontWeight: '500', color: '#8A5E36'}}>상담·오시는 길</p>
<h2 style={{margin: '0 0 24px', fontFamily: "'Noto Serif KR', serif", fontSize: 'clamp(24px, 4.5vw, 32px)', lineHeight: '1.4', fontWeight: '700'}}>수업 중에는 전화가 어려워<br />문자 또는 신청서를 남겨 주세요</h2>
<div style={{background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '12px', padding: '20px 22px', marginBottom: '20px'}}>
<p style={{margin: '0 0 4px', fontWeight: '700'}}>전라중학교 바로 옆 상가 1층</p>
<p style={{margin: '0 0 14px', fontSize: '15px', color: '#55665C'}}>에코시티 데시앙 14블럭 상가 · 세병로 버스정류장 앞</p>
<div style={{display: 'flex', flexWrap: 'wrap', gap: '10px'}}>
<a href="https://map.naver.com/p/search/%EC%A0%84%EC%A3%BC%20%EC%97%90%EC%BD%94%EC%8B%9C%ED%8B%B0%20%EB%8D%B0%EC%8B%9C%EC%95%99%2014%EB%B8%94%EB%9F%AD" target="_blank" rel="noopener noreferrer" style={{textDecoration: 'none', border: '1px solid #2F4F3E', padding: '9px 16px', borderRadius: '8px', fontSize: '15px', fontWeight: '500'}}>네이버 지도로 보기</a>
<a href="https://map.kakao.com/?q=%EC%A0%84%EC%A3%BC%20%EC%97%90%EC%BD%94%EC%8B%9C%ED%8B%B0%20%EB%8D%B0%EC%8B%9C%EC%95%99%2014%EB%B8%94%EB%9F%AD" target="_blank" rel="noopener noreferrer" style={{textDecoration: 'none', border: '1px solid #2F4F3E', padding: '9px 16px', borderRadius: '8px', fontSize: '15px', fontWeight: '500'}}>카카오맵으로 보기</a>
</div>
</div>
<dl style={{margin: '0', display: 'grid', gridTemplateColumns: '88px minmax(0, 1fr)', gap: '10px 12px', fontSize: '15px'}}>
<dt style={{color: '#55665C'}}>주소</dt><dd style={{margin: '0'}}>전북특별자치도 전주시 덕진구 송천동2가 1296, 에코시티 데시앙 14블럭 상가 1층</dd>
<dt style={{color: '#55665C'}}>전화</dt><dd style={{margin: '0'}}><a href="tel:010-6411-0291" style={{fontWeight: '500'}}>010-6411-0291</a></dd>
</dl>
</div>
<div style={{flex: '1 1 440px', minWidth: '0', background: '#FFFFFF', border: '1px solid #E2DED1', borderRadius: '16px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '16px', boxSizing: 'border-box'}}>
<p style={{margin: '0', fontSize: '20px', fontWeight: '700'}}>진단평가·상담 신청</p>
<p style={{margin: '0', color: '#55665C', fontSize: '15px'}}>아래 내용을 문자로 보내 주시면 수업이 끝난 뒤 원장이 직접 연락드립니다.</p>
<ul style={{margin: '0', padding: '16px 20px', listStyle: 'none', background: '#F8F6EF', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '15px', color: '#3E5246'}}>
<li>· 학생 학년과 학교</li>
<li>· 현재 진도와 걱정되는 단원</li>
<li>· 연락 가능한 시간</li>
</ul>
<a href="sms:01064110291?&body=%5B%ED%99%8D%EC%8C%A4%20%EC%88%98%ED%95%99%20%EC%83%81%EB%8B%B4%20%EC%8B%A0%EC%B2%AD%5D%0A%ED%95%99%EB%85%84%C2%B7%ED%95%99%EA%B5%90%3A%20%0A%ED%98%84%EC%9E%AC%20%EC%A7%84%EB%8F%84%C2%B7%EA%B1%B1%EC%A0%95%EB%90%98%EB%8A%94%20%EB%8B%A8%EC%9B%90%3A%20%0A%EC%97%B0%EB%9D%BD%20%EA%B0%80%EB%8A%A5%ED%95%9C%20%EC%8B%9C%EA%B0%84%3A%20" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '52px', borderRadius: '8px', background: '#2F4F3E', color: '#F8F6EF', textDecoration: 'none', fontWeight: '500', fontSize: '16px'}}>문자로 상담 신청하기</a>
<a href="tel:010-6411-0291" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '52px', borderRadius: '8px', border: '1px solid #2F4F3E', textDecoration: 'none', fontWeight: '500', fontSize: '16px'}}>전화하기 010-6411-0291</a>
<p style={{margin: '0', fontSize: '13px', color: '#55665C'}}>수업 중에는 전화를 받기 어려워요. 문자를 남겨 주시면 확인하는 대로 연락드립니다.</p>
</div>
</section>

<footer style={{background: '#2F4F3E', color: '#D7DFD9', fontSize: '14px'}}>
<div style={{maxWidth: '1160px', margin: '0 auto', padding: '40px 24px', display: 'flex', flexWrap: 'wrap', gap: '16px 40px', justifyContent: 'space-between'}}>
<div>
<p style={{margin: '0 0 6px', fontFamily: "'Noto Serif KR', serif", fontSize: '20px', fontWeight: '700', color: '#F8F6EF'}}>홍쌤 수학</p>
<p style={{margin: '0'}}>교육청 등록 진행 중 · 대표 홍효진</p>
<p style={{margin: '0'}}>전북특별자치도 전주시 덕진구 송천동2가 1296, 에코시티 데시앙 14블럭 상가 1층 · 010-6411-0291</p>
</div>
<nav aria-label="하단 메뉴" style={{display: 'flex', flexWrap: 'wrap', gap: '8px 20px', alignItems: 'flex-start'}}>
<a href="#fees" style={{color: '#F8F6EF', padding: '4px 0'}}>교습비 안내</a>
<a href="tel:010-6411-0291" style={{color: '#F8F6EF', padding: '4px 0'}}>전화 상담</a>
<a href="/login" style={{color: '#F8F6EF', padding: '4px 0'}}>학부모·학생 로그인</a>
</nav>
</div>
</footer>

</div>
  );
}
