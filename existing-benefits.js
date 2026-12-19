// 기존·병행 지원사업 데이터와 검색·필터 순수 로직 (외부 API 없음, 브라우저 로컬 처리)
// 금액·조건은 2026-12-19 기준으로 공식 출처를 확인해 기입했습니다. 신청 전 공식 출처에서 최신 내용을 확인하세요.

export const CHECKED_AT = '2026-12-19';
export const BASIS_LABEL = '2026년 기준';

export const BENEFIT_CATEGORIES = ['전체', '임신·출산', '보육·교육', '휴직·소득', '의료·바우처', '다자녀', '지자체 안내'];
export const DATA_CATEGORIES = BENEFIT_CATEGORIES.filter((c) => c !== '전체');

export const REFORM_STATUS = {
  INTEGRATED: '통합 대상',
  SEPARATE: '별도 유지',
  CHECK: '변동 확인 필요',
};
export const REFORM_STATUS_LIST = Object.values(REFORM_STATUS);

const C = REFORM_STATUS;

export const EXISTING_BENEFITS = [
  // ── 기존 3대(비교 기준) ──
  {
    id: 'first-meeting-voucher',
    name: '첫만남이용권',
    category: '임신·출산',
    extraCategories: ['보육·교육'],
    reformStatus: C.INTEGRATED,
    summary: '2024년 이후 출생아로서 주민등록상 생년월일부터 2년이 지나지 않은 아동',
    support:
      '출생아 1인당 국민행복카드 바우처 지급(첫째 200만 원, 둘째 이상 300만 원). 출생일부터 2년 내 사용. 2027년 개편 아이맞이지원금으로 통합될 예정인 기존 3대 사업입니다.',
    applyVia: '복지로, 정부24, 읍면동 행정복지센터',
    sourceUrl: 'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00004656',
    sourceLabel: '복지로 공식 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'parent-benefit',
    name: '부모급여',
    category: '임신·출산',
    extraCategories: ['보육·교육'],
    reformStatus: C.INTEGRATED,
    summary: '만 2세 미만(0~23개월) 모든 아동',
    support:
      '가정양육 시 0세 월 100만 원, 1세 월 50만 원 현금 지급. 어린이집 이용 시 보육료를 뺀 차액 지급. 2027년 개편 아이맞이지원금·가정보육 가산금으로 전환될 예정인 기존 3대 사업입니다.',
    applyVia: '복지로, 정부24, 읍면동 행정복지센터',
    sourceUrl: 'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00004657',
    sourceLabel: '복지로 공식 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'child-allowance',
    name: '아동수당',
    category: '임신·출산',
    extraCategories: ['보육·교육'],
    reformStatus: C.INTEGRATED,
    summary: '2026년 기준 만 9세 미만 아동',
    support:
      '아동 1인당 월 10만 원 현금 지급(2026년부터 만 9세 미만, 2030년까지 만 13세 미만으로 단계 확대). 비수도권 월 0.5만 원, 인구감소지역 월 1만~2만 원 추가. 2027년 개편 아동기본수당으로 통합될 예정인 기존 3대 사업입니다.',
    applyVia: '복지로, 정부24, 읍면동 행정복지센터',
    sourceUrl: 'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001171',
    sourceLabel: '복지로 공식 안내',
    checkedAt: CHECKED_AT,
  },

  // ── 임신·출산 ──
  {
    id: 'maternity-checkup-voucher',
    name: '임신·출산 진료비 지원(국민행복카드)',
    category: '임신·출산',
    reformStatus: C.SEPARATE,
    summary: '임신·출산(유산·사산 포함)이 확인된 건강보험 가입자·피부양자, 2세 미만 영유아의 법정대리인',
    support:
      '임신 1회당 100만 원(다태아는 태아당 100만 원, 기본 140만 원), 분만취약지 거주 시 20만 원 추가. 국민행복카드로 임산부와 2세 미만 영유아의 진료비·약제비·치료재료 본인부담금 결제. 분만예정일·출산일부터 2년까지 사용.',
    applyVia: '국민건강보험공단 지사, 국민행복카드 발급 카드사, 정부24(임신만)',
    sourceUrl: 'https://www.gov.kr/portal/rcvfvrSvc/dtlEx/SD0000007672',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'infertility-treatment',
    name: '난임부부 시술비 지원',
    category: '임신·출산',
    reformStatus: C.SEPARATE,
    summary: '난임 진단을 받고 보조생식술(인공수정·체외수정)을 받는 부부',
    support:
      '체외수정 신선배아 회당 최대 110만 원, 동결배아 회당 최대 50만 원, 인공수정 회당 최대 30만 원. 배아동결비 최대 30만 원, 유산방지제·착상보조제 각 최대 20만 원. 2022년 지방이양 사업이라 지자체별 기준 차이가 있습니다.',
    applyVia: '주소지 보건소, e보건소 공공보건포털, 정부24',
    sourceUrl: 'https://www.gov.kr/portal/service/serviceInfo/SME000000100',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'postpartum-care',
    name: '산모·신생아 건강관리 지원',
    category: '임신·출산',
    reformStatus: C.SEPARATE,
    summary: '출산 가정(기초생활수급자·차상위계층, 건강보험료 기준 중위소득 150% 이하 등)',
    support:
      '산모·신생아 건강관리사가 출산 가정을 방문해 산후관리를 돕는 바우처(이용권) 지급. 단태아 첫째아 표준 10일 기준 정부지원 116.5만 원(소득유형별 차등), 단축 5일~연장 15일 선택. 지자체별 예외 지원은 보건소에서 확인하세요.',
    applyVia: '주소지 보건소, 복지로, 정부24',
    sourceUrl: 'https://www.gov.kr/portal/service/serviceInfo/PTR000050390',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'high-risk-pregnancy',
    name: '고위험 임산부 의료비 지원',
    category: '임신·출산',
    reformStatus: C.SEPARATE,
    summary: '19대 고위험 임신질환으로 진단받고 입원치료를 받은 임산부(2024년부터 소득 기준 없음)',
    support:
      '입원치료비 중 전액본인부담금·비급여 진료비의 90%(의료급여수급자 100%)를 1인당 최대 300만 원까지 지원. 병실입원료·환자특식 등은 제외. 분만일로부터 6개월 이내 신청.',
    applyVia: '주소지 보건소, 정부24, e보건소(아이마중 앱)',
    sourceUrl: 'https://www.gov.kr/portal/service/serviceInfo/135200000114',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },

  // ── 보육·교육 ──
  {
    id: 'daycare-fee',
    name: '어린이집 보육료 지원(0~5세)',
    category: '보육·교육',
    reformStatus: C.SEPARATE,
    summary: '어린이집을 이용하는 0~5세 영유아(소득 무관 전 계층)',
    support:
      '2026년 기본보육 기준 정부지원 단가 월 0세 58.4만 원, 1세 51.5만 원, 2세 42.6만 원, 3~5세 누리과정 28만 원. 연장보육료는 시간당 별도 추가 지원.',
    applyVia: '복지로, 읍면동 행정복지센터, 아이사랑 포털',
    sourceUrl: 'https://www.gov.kr/portal/rcvfvrSvc/dtlEx/134200005036',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'kindergarten-fee',
    name: '유아학비(누리과정)',
    category: '보육·교육',
    reformStatus: C.SEPARATE,
    summary: '유치원을 이용하는 3~5세 유아(소득 무관 전 계층)',
    support:
      '2026년 기준 유아학비 월 최대 국·공립 10만 원, 사립 28만 원. 방과후 과정비는 국·공립 5만 원, 사립 7만 원(월 최대). 어린이집 보육료·가정양육수당과 중복 지원 불가.',
    applyVia: '복지로, 읍면동 행정복지센터, 아이사랑 포털',
    sourceUrl: 'https://www.childcare.go.kr/',
    sourceLabel: '아이사랑 포털 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'home-care-allowance',
    name: '가정양육수당(개편 전)',
    category: '보육·교육',
    reformStatus: C.SEPARATE,
    summary: '어린이집·유치원·종일제 아이돌봄을 이용하지 않는 24~85개월 아동',
    support:
      '월 10만 원 현금 지원(초등학교 취학년도 2월까지). 부모급여 개편 전 0~23개월 양육수당은 2023년부터 부모급여로 전환되어, 가정양육수당은 24개월 이상부터 지급합니다.',
    applyVia: '복지로, 정부24, 읍면동 행정복지센터',
    sourceUrl: 'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003253',
    sourceLabel: '복지로 공식 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'child-care-service',
    name: '아이돌봄서비스',
    category: '보육·교육',
    reformStatus: C.SEPARATE,
    summary: '생후 3개월~12세 이하 아동이 있는 맞벌이·한부모·다자녀·장애부모·양육공백 가정 등(기준 중위소득 200% 이하)',
    support:
      '아이돌보미가 가정으로 찾아가는 돌봄(시간제 연 960시간, 영아종일제 월 200시간 이내 등). 2026년 시간제 기본형 시간당 12,790원, 소득유형에 따라 10~85% 정부지원.',
    applyVia: '아이돌봄 포털(idolbom.go.kr), 읍면동 행정복지센터',
    sourceUrl: 'https://idolbom.go.kr/front/biz/srvcGuide',
    sourceLabel: '아이돌봄 포털 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'part-time-childcare',
    name: '시간제 보육',
    category: '보육·교육',
    reformStatus: C.SEPARATE,
    summary: '어린이집·유치원을 이용하지 않고 부모급여(현금) 또는 가정양육수당을 받는 6~36개월 미만 영아',
    support:
      '지정 제공기관을 시간(시간대) 단위로 이용. 시간제보육료 5,000원 중 정부지원 3,000원, 부모 자부담 2,000원. 정부지원은 월 60시간까지.',
    applyVia: '아이사랑 포털, 시간제보육 콜센터(1661-9361), 제공기관',
    sourceUrl: 'https://www.childcare.go.kr/',
    sourceLabel: '아이사랑 포털 안내',
    checkedAt: CHECKED_AT,
  },

  // ── 휴직·소득 ──
  {
    id: 'maternity-leave-benefit',
    name: '출산전후휴가급여',
    category: '휴직·소득',
    reformStatus: C.SEPARATE,
    summary: '출산전후(유산·사산)휴가를 부여받고 휴가가 끝난 날 이전 고용보험 피보험 단위기간이 180일 이상인 근로자',
    support:
      '우선지원대상기업은 휴가기간(단태아 90일, 미숙아 100일, 다태아 120일) 통상임금 지급(상한 30일 기준 220만 원, 하한 최저임금). 대규모기업은 60일 초과분(30일 한도) 지급. 휴가 시작 후 1개월~종료 후 12개월 내 신청.',
    applyVia: '고용24, 관할 고용센터',
    sourceUrl: 'https://www.gov.kr/portal/rcvfvrSvc/dtlEx/WII000001460',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'parental-leave-benefit',
    name: '육아휴직급여(6+6 부모육아휴직제 포함)',
    category: '휴직·소득',
    reformStatus: C.SEPARATE,
    summary: '만 8세 이하 또는 초등학교 2학년 이하 자녀를 둔 근로자(육아휴직 30일 이상, 피보험 단위기간 180일 이상)',
    support:
      '1~3개월 통상임금 100%(월 최대 250만 원), 4~6개월 100%(200만 원), 7개월 이후 80%(160만 원). 자녀 생후 18개월 내 부모가 모두 육아휴직하면 첫 6개월 부모 각각 월 최대 250~450만 원(6+6 부모육아휴직제).',
    applyVia: '고용24, 관할 고용센터',
    sourceUrl:
      'https://m.work24.go.kr/cm/c/f/1100/selecSystInfo.do?currentPageNo=1&recordCountPerPage=10&systClId=SC00000247&systId=SI00000402',
    sourceLabel: '고용24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'reduced-hours-benefit',
    name: '육아기 근로시간 단축급여',
    category: '휴직·소득',
    reformStatus: C.SEPARATE,
    summary: '만 12세 이하 또는 초등학교 6학년 이하 자녀를 둔 근로자(단축 30일 이상, 피보험 단위기간 180일 이상)',
    support:
      '주당 15~35시간으로 단축하면 매주 최초 10시간 단축분은 월 통상임금 100%(상한 250만 원), 나머지 단축분은 80%(상한 160만 원) 지급. 육아휴직 미사용 기간을 2배 가산해 최대 3년.',
    applyVia: '고용24, 관할 고용센터',
    sourceUrl: 'https://www.work24.go.kr/',
    sourceLabel: '고용24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'child-tax-credit',
    name: '자녀장려금',
    category: '휴직·소득',
    reformStatus: C.SEPARATE,
    summary: '총소득 7,000만 원 미만 홑벌이·맞벌이 가구의 18세 미만 부양자녀(재산 2.4억 원 미만)',
    support:
      '부양자녀 1인당 최대 100만 원(최소 50만 원), 자녀 수만큼 합산. 재산 1.7억~2.4억 원 미만은 산정액의 50% 지급. 매년 5월 신청.',
    applyVia: '국세청 홈택스, 장려금 상담센터(1566-3636)',
    sourceUrl: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7782&mi=2451',
    sourceLabel: '국세청 안내',
    checkedAt: CHECKED_AT,
  },

  // ── 의료·바우처 ──
  {
    id: 'diaper-formula',
    name: '기저귀·조제분유 지원',
    category: '의료·바우처',
    reformStatus: C.SEPARATE,
    summary:
      '만 2세 미만 영아를 둔 기초생활수급·차상위·한부모 가구, 기준 중위소득 100% 이하 장애인·다자녀(2명 이상) 가구',
    support:
      '기저귀 월 9만 원, 조제분유 월 11만 원(기저귀+조제분유 월 20만 원)을 국민행복카드 바우처로 지급. 조제분유는 산모 사망·질병 등으로 모유수유가 어려운 경우 등 지원. 출생 60일 이내 신청 시 24개월분 모두 지원.',
    applyVia: '복지로, 보건소, 읍면동 행정복지센터',
    sourceUrl: 'https://www.bokjiro.go.kr/ssis-teu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00000092',
    sourceLabel: '복지로 공식 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'infant-health-check',
    name: '영유아 건강검진',
    category: '의료·바우처',
    reformStatus: C.SEPARATE,
    summary: '생후 14일~71개월(6세 미만) 모든 영유아',
    support:
      '건강검진 8회, 구강검진 4회 비용 전액 지원(기간 내 검진 시 본인부담 없음). 성장·발달 이상, 시각·청각 이상, 비만, 안전사고, 치아우식증 등을 확인합니다.',
    applyVia: '국민건강보험공단 안내문 수령 후 검진기관 방문',
    sourceUrl: 'https://www.mohw.go.kr/menu.es?mid=a10706020200',
    sourceLabel: '보건복지부 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'child-vaccination',
    name: '국가예방접종(어린이)',
    category: '의료·바우처',
    reformStatus: C.SEPARATE,
    summary: '12세 이하 어린이(2026년 기준 2013-01-01 이후 출생자)',
    support:
      '국가예방접종 17개 감염병 접종비용 전액 지원. BCG(피내용)·Hib·PCV는 생후 59개월까지, 로타바이러스는 생후 8개월 0일까지 등 백신별 지원 연령 차이가 있습니다.',
    applyVia: '전국 보건소·위탁의료기관, 예방접종도우미',
    sourceUrl: 'https://www.gov.kr/portal/service/serviceInfo/326000000053',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'premature-congenital',
    name: '미숙아·선천성이상아 의료비 지원',
    category: '의료·바우처',
    reformStatus: C.SEPARATE,
    summary:
      '출생 후 24시간 내 신생아중환자실에 입원한 미숙아, 출생 후 2년 내 선천성이상(Q코드)으로 진단받고 입원·수술한 아동(소득 기준 없음)',
    support:
      '미숙아는 출생체중·재태기간에 따라 1인당 최고 400만~2,000만 원, 선천성이상아는 최고 700만 원. 지원 대상 의료비 100만 원 이하 전액, 100만 원 초과분은 90% 지원. 최종 퇴원일로부터 6개월 내 신청.',
    applyVia: '주소지 보건소, e보건소, 아이마중 앱',
    sourceUrl: 'https://www.gov.kr/portal/service/serviceInfo/SME000000110',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'energy-voucher',
    name: '에너지바우처',
    category: '의료·바우처',
    reformStatus: C.SEPARATE,
    summary:
      '생계·의료·주거·교육급여 수급 세대 중 영유아·임산부·다자녀(19세 미만 자녀 2명 이상)·노인·장애인 등이 있는 세대',
    support:
      '2026년 가구원 수별 총 29.5만~70.1만 원(1인 295,200원, 2인 407,500원, 3인 532,700원, 4인 이상 701,300원). 전기·도시가스·지역난방·등유·LPG·연탄 구입에 사용, 2026-06-15~12-31 신청.',
    applyVia: '복지로, 읍면동 행정복지센터',
    sourceUrl: 'https://www.gov.kr/portal/rcvfvrSvc/dtlEx/B55353000001',
    sourceLabel: '정부24 안내',
    checkedAt: CHECKED_AT,
  },

  // ── 다자녀·주거 ──
  {
    id: 'multi-child-scholarship',
    name: '다자녀 국가장학금',
    category: '다자녀',
    reformStatus: C.SEPARATE,
    summary: '다자녀 가구의 대학생(자녀 서열·학자금 지원구간별 차등)',
    support:
      '학자금 지원구간별 학기 최대 67.5만~305만 원(연 135만~610만 원), 셋째 이상은 학기 100만 원(연 200만 원). 기초·차상위는 등록금 범위 내 전액 지원.',
    applyVia: '한국장학재단 홈페이지·모바일 앱',
    sourceUrl: 'https://www.kosaf.go.kr/ko/scholar.do?pg=scholarship05_12_10&ttab1=1',
    sourceLabel: '한국장학재단 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'multi-child-utility',
    name: '다자녀 공공요금 감면(전기·가스·수도)',
    category: '다자녀',
    reformStatus: C.SEPARATE,
    summary: '자녀 3명 이상 다자녀 가구(전기·도시가스). 수도요금 감면은 지자체별 기준 확인 필요',
    support:
      '전기요금 월 30%(월 최대 16,000원), 도시가스 취사난방용 동절기(12~3월) 월 18,000원·그 외 월 2,470원 감면. 수도요금 감면은 지자체마다 대상·금액이 달라 주민센터에서 확인해야 합니다.',
    applyVia: '한국전력공사(123), 도시가스 공급사, 주민센터',
    sourceUrl:
      'https://www.easylaw.go.kr/CSP/CnpClsMain.laf?ccfNo=5&cciNo=1&cnpClsNo=2&csmSeq=1126&popMenu=ov',
    sourceLabel: '찾기쉬운 생활법령정보 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'newborn-loan',
    name: '신생아 특례대출(디딤돌·버팀목)',
    category: '다자녀',
    reformStatus: C.SEPARATE,
    summary: '대출접수일 기준 2년 내 출산·입양(2023-01-01 이후 출생아)한 무주택 세대주 등',
    support:
      '디딤돌(주택구입) 최대 4억 원·금리 연 1.8~4.5%, 버팀목(전세자금) 최대 2.4억 원·금리 연 1.3~4.3%. 부부합산 소득 1.3억 원 이하(맞벌이 2억 원 이하) 등 요건이 있습니다.',
    applyVia: '주택도시기금 수탁은행(우리·국민·하나·신한·농협 등)',
    sourceUrl: 'https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030801.jsp',
    sourceLabel: '주택도시기금 안내',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'newborn-special-supply',
    name: '공공분양 신생아 특별공급',
    category: '다자녀',
    reformStatus: C.SEPARATE,
    summary: '입주자모집공고일 현재 2세 미만 자녀(태아·입양 자녀 포함)가 있는 무주택세대구성원',
    support:
      '국민주택 건설량의 15%, 85㎡ 이하 민영주택의 10%를 추첨으로 특별공급. 소득·자산 요건과 1순위 요건을 함께 충족해야 합니다. 청약홈에서 공고를 확인하세요.',
    applyVia: '청약홈, 한국토지주택공사(LH), 지방공기업',
    sourceUrl: 'https://www.easylaw.go.kr/CSP/CnpClsMain.laf?ccfNo=2&cciNo=1&cnpClsNo=5&csmSeq=1773',
    sourceLabel: '찾기쉬운 생활법령정보 안내',
    checkedAt: CHECKED_AT,
  },

  // ── 지자체 안내(임의 액수 단정 없음, 공식 검색 링크만 연결) ──
  {
    id: 'local-childbirth-grant',
    name: '지자체 출산장려금·산후조리비',
    category: '지자체 안내',
    reformStatus: C.CHECK,
    summary: '거주 지자체별 출산·양육 지원금(지역마다 대상·금액·거주 요건이 다름)',
    support:
      '출산장려금·산후조리비 등은 지자체 조례로 정하며, 2027년 정부 개편에 맞춰 조정될 수 있습니다. 이 앱은 특정 금액을 안내하지 않습니다. 복지로 서비스 찾기에서 시·도와 시·군·구를 고르고 ‘지자체’ 탭에서 확인하세요.',
    applyVia: '복지로 지자체 복지서비스 찾기, 주민센터',
    sourceUrl:
      'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52005M.do?page=1&orderBy=date&tabId=2&searchTerm=%EC%B6%9C%EC%82%B0',
    sourceLabel: '복지로 지자체 복지서비스 찾기',
    checkedAt: CHECKED_AT,
  },
  {
    id: 'local-pregnancy-support',
    name: '지자체 임신·출산·육아 지원제도 찾기',
    category: '지자체 안내',
    reformStatus: C.CHECK,
    summary: '임산부 교통비·산후조리비·출산축하금·다자녀 지원 등 지자체별 사업',
    support:
      '같은 사업도 시·군·구마다 대상과 금액이 달라, 복지로 서비스 찾기에서 ‘지자체’ 탭을 누르고 거주지 기준으로 검색하는 것이 가장 정확합니다. 정부24 보조금24에서도 확인할 수 있습니다.',
    applyVia: '복지로 지자체 복지서비스 찾기, 주민센터(정부24 보조금24)',
    sourceUrl:
      'https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52005M.do?page=1&orderBy=date&tabId=2',
    sourceLabel: '복지로 지자체 복지서비스 찾기',
    checkedAt: CHECKED_AT,
  },
];

const BOUNDARY_GUIDANCE = {
  not_eligible: {
    title: '조건 확인 후 신청 가능한 기존·병행 사업',
    description:
      '2026-12-31 이하 출생아는 2027년 7월 개편 대상이 아니지만, 아래 기존 사업은 소득·재산·연령 등 조건을 확인한 뒤 신청·이용할 수 있습니다. 통합 대상 3대 사업(첫만남이용권·부모급여·아동수당)부터 확인해 보세요.',
    hint: '검색어나 카테고리 버튼으로 찾아볼 수 있고, 아이 나이·소득 기준에 따라 대상이 달라질 수 있습니다.',
    showSearch: true,
  },
  retroactive_july_settlement: {
    title: '조건 확인 후 신청 가능한 기존·병행 사업',
    description:
      '2027-01-01~06-30 출생아는 출생월~6월에 기존 급여를 먼저 받고 7월에 차액을 정산하는 예상입니다. 조건을 확인한 뒤 신청할 수 있는 기존 사업을 함께 챙겨 보세요.',
    hint: '통합 대상 3대 사업은 2027년 개편과 이어지고, 나머지 기존 사업은 별도로 유지됩니다.',
    showSearch: true,
  },
  new_system: {
    title: '조건 확인 후 신청 가능한 기존·병행 사업',
    description:
      '2027-07-01 이후 출생아도 새 제도와 별도로 조건을 확인한 뒤 신청·이용할 수 있는 기존 사업이 있습니다. 아래에서 검색해 보세요.',
    hint: '통합 대상 3대 사업은 새 제도(아이맞이지원금·아동기본수당)와의 관계를 배지로 표시합니다.',
    showSearch: true,
  },
  default: {
    title: '조건 확인 후 신청 가능한 기존·병행 사업',
    description:
      '2027년 개편 3대 사업 외에 조건을 확인한 뒤 신청·이용할 수 있는 임신·출산·보육·휴직·의료·다자녀·지자체 지원사업을 함께 찾아볼 수 있습니다.',
    hint: '출산(예정)일을 입력하면 출생일 경계에 맞춰 조건 확인 후 신청 가능한 사업을 안내합니다.',
    showSearch: true,
  },
};

export function getBoundaryGuidance(boundary) {
  return BOUNDARY_GUIDANCE[boundary] || BOUNDARY_GUIDANCE.default;
}

function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

// 항목이 속한 모든 카테고리(대표 category + 보조 extraCategories)를 중복 없이 반환합니다.
export function getBenefitCategories(item) {
  const primary = typeof item?.category === 'string' ? item.category : '';
  const extra = Array.isArray(item?.extraCategories) ? item.extraCategories : [];
  return [primary, ...extra].filter((category, index, list) => category && list.indexOf(category) === index);
}

function haystack(item) {
  return normalize(
    [item.name, ...getBenefitCategories(item), item.reformStatus, item.summary, item.support, item.applyVia].join(' '),
  );
}

export function searchExistingBenefits({ query = '', category = '전체' } = {}, items = EXISTING_BENEFITS) {
  if (category !== '전체' && !DATA_CATEGORIES.includes(category)) return [];
  const tokens = String(query ?? '')
    .trim()
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);

  return items.filter((item) => {
    if (category !== '전체' && !getBenefitCategories(item).includes(category)) return false;
    if (tokens.length === 0) return true;
    const text = haystack(item);
    return tokens.every((token) => text.includes(token));
  });
}

export function countByStatus(items = EXISTING_BENEFITS) {
  const counts = {};
  for (const status of REFORM_STATUS_LIST) counts[status] = 0;
  for (const item of items) {
    if (counts[item.reformStatus] !== undefined) counts[item.reformStatus] += 1;
  }
  return counts;
}

// 카테고리별 건수: 항목이 여러 카테고리에 속하면 각 카테고리에 모두 집계합니다.
export function countByCategory(items = EXISTING_BENEFITS) {
  const counts = {};
  for (const category of DATA_CATEGORIES) counts[category] = 0;
  for (const item of items) {
    for (const category of getBenefitCategories(item)) {
      if (counts[category] !== undefined) counts[category] += 1;
    }
  }
  return counts;
}

// 둘 이상의 카테고리에 중복 포함된 사업(부모급여·아동수당·첫만남이용권).
export function getOverlappingCategoryItems(items = EXISTING_BENEFITS) {
  return items.filter((item) => getBenefitCategories(item).length > 1);
}

// 카테고리 필터 건수 합계가 전체 사업 수보다 큰 이유를 한 줄로 안내한다.
export function buildCategoryCountNote(items = EXISTING_BENEFITS) {
  const overlapping = getOverlappingCategoryItems(items);
  if (overlapping.length === 0) return '';
  const names = overlapping.map((item) => item.name).join('·');
  return `일부 사업(${names})은 두 카테고리에 중복 포함돼 합계가 전체 ${items.length}개보다 많아요.`;
}

// HTML 안전 이스케이프: 검색어·데이터는 모두 사용자 브라우저 안에서만 다루지만 raw HTML 주입을 막는다.
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 검색어 토큰과 일치하는 부분을 escapeHtml한 뒤 <mark>로 감싼 HTML 문자열을 돌려준다.
// 원문·검색어 어느 쪽도 raw HTML로 들어가지 않고, 출력의 태그는 아래 <mark> 하나뿐이다.
export function highlightTextHtml(text, query = '') {
  const source = String(text ?? '');
  const tokens = String(query ?? '')
    .trim()
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);
  if (tokens.length === 0 || source === '') return escapeHtml(source);

  const ranges = [];
  for (const token of tokens) {
    const chars = Array.from(token);
    if (chars.length === 0) continue;
    // 검색(haystack)이 공백을 무시하므로 하이라이트도 글자 사이 공백을 허용해 맞춘다.
    const pattern = chars.map(escapeRegExp).join('\\s*');
    const re = new RegExp(pattern, 'gi');
    let match;
    while ((match = re.exec(source)) !== null) {
      if (match[0].length === 0) {
        re.lastIndex += 1;
        continue;
      }
      ranges.push([match.index, match.index + match[0].length]);
    }
  }
  if (ranges.length === 0) return escapeHtml(source);

  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged = [];
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) {
      if (end > last[1]) last[1] = end;
    } else {
      merged.push([start, end]);
    }
  }

  let out = '';
  let cursor = 0;
  for (const [start, end] of merged) {
    out += escapeHtml(source.slice(cursor, start));
    out += `<mark class="search-mark">${escapeHtml(source.slice(start, end))}</mark>`;
    cursor = end;
  }
  out += escapeHtml(source.slice(cursor));
  return out;
}

const REQUIRED_FIELDS = ['id', 'name', 'category', 'reformStatus', 'summary', 'support', 'applyVia', 'sourceUrl', 'sourceLabel', 'checkedAt'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateExistingBenefits(items = EXISTING_BENEFITS) {
  const errors = [];
  if (!Array.isArray(items)) return ['데이터는 배열이어야 합니다.'];
  const seenIds = new Set();

  items.forEach((item, index) => {
    const label = item && item.id ? item.id : `#${index}`;
    for (const field of REQUIRED_FIELDS) {
      if (typeof item[field] !== 'string' || item[field].trim() === '') {
        errors.push(`${label}: 필수 필드 '${field}'가 비어 있습니다.`);
      }
    }
    if (seenIds.has(item.id)) errors.push(`${label}: 중복된 id입니다.`);
    seenIds.add(item.id);
    if (!DATA_CATEGORIES.includes(item.category)) errors.push(`${label}: 알 수 없는 category '${item.category}'`);
    if (item.extraCategories !== undefined) {
      if (!Array.isArray(item.extraCategories)) {
        errors.push(`${label}: extraCategories는 배열이어야 합니다.`);
      } else {
        for (const category of item.extraCategories) {
          if (!DATA_CATEGORIES.includes(category)) {
            errors.push(`${label}: 알 수 없는 extraCategories '${category}'`);
          }
          if (category === item.category) {
            errors.push(`${label}: extraCategories에 category와 같은 값이 있습니다.`);
          }
        }
      }
    }
    if (!REFORM_STATUS_LIST.includes(item.reformStatus)) {
      errors.push(`${label}: 알 수 없는 reformStatus '${item.reformStatus}'`);
    }
    if (typeof item.sourceUrl === 'string' && !/^https:\/\//.test(item.sourceUrl)) {
      errors.push(`${label}: sourceUrl은 https여야 합니다.`);
    }
    if (typeof item.checkedAt === 'string' && !DATE_RE.test(item.checkedAt)) {
      errors.push(`${label}: checkedAt은 YYYY-MM-DD 형식이어야 합니다.`);
    }
  });

  return errors;
}
