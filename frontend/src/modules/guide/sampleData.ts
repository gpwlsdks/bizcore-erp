/**
 * 화면 가이드용 예시 데이터 (서버 없이 화면 배치만 보여주기 위한 가짜 데이터).
 * 실제 화면을 만들 때는 이 파일 대신 API 를 부른다.
 */

export type OrderStatus = '접수' | '진행' | '완료';

export interface Customer {
  customerCode: string;
  customerName: string;
  bizRegNo: string;
  ceoName: string;
  phone: string;
  region: string;
  useYn: 'Y' | 'N';
  remark: string;
}

export interface Order {
  orderNo: string;
  customerCode: string;
  customerName: string;
  orderDate: string;
  status: OrderStatus;
  itemCount: number;
  amount: number;
}

export interface OrderItem {
  key: string;
  orderNo: string;
  lineNo: number;
  itemCode: string;
  itemName: string;
  qty: number;
  unitPrice: number;
  amount: number;
}

export interface OrderHistory {
  key: string;
  orderNo: string;
  seq: number;
  date: string;
  action: string;
  userName: string;
}

export interface SearchCondition {
  from: string;
  to: string;
  keyword: string;
  status: '' | OrderStatus;
  region: string;
}

export const REGIONS = ['서울', '경기', '인천', '부산', '대구', '광주', '대전'];
export const STATUSES: OrderStatus[] = ['접수', '진행', '완료'];

export const defaultCondition = (): SearchCondition => ({
  from: '2026-07-01',
  to: '2026-10-31',
  keyword: '',
  status: '',
  region: '',
});

// 항상 같은 데이터가 나오도록 고정된 난수
let seed = 20261106;
const random = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const pad = (n: number, size: number) => String(n).padStart(size, '0');

const COMPANY_NAMES = [
  '한빛상사', '대성산업', '미래전자', '서울유통', '동해물산', '청솔식품', '태양기계', '새봄화학', '바른건설', '하늘테크',
  '누리무역', '가온소재', '다온물류', '라온상회', '마루산업', '보람제약', '소망패션', '아름가구', '이음통신', '푸른농산',
];
const CEO_NAMES = ['김민준', '이서연', '박도윤', '최지우', '정하준', '강서윤', '조시우', '윤하은', '장예준', '임지민'];
const ITEMS = [
  ['IT001', 'A4 복사용지', 25000],
  ['IT002', '볼펜(흑) 12입', 6000],
  ['IT003', '토너 카트리지', 89000],
  ['IT004', '모니터 27인치', 310000],
  ['IT005', '무선 마우스', 32000],
  ['IT006', '사무용 의자', 185000],
  ['IT007', '파일 박스', 4500],
  ['IT008', '노트북 거치대', 41000],
] as const;

function generate() {
  const customers: Customer[] = COMPANY_NAMES.map((name, i) => ({
    customerCode: `C${pad(i + 1, 4)}`,
    customerName: name,
    bizRegNo: `${between(100, 899)}-${pad(between(1, 99), 2)}-${pad(between(1, 99999), 5)}`,
    ceoName: pick(CEO_NAMES),
    phone: `02-${between(200, 999)}-${pad(between(0, 9999), 4)}`,
    region: pick(REGIONS),
    useYn: i % 9 === 8 ? 'N' : 'Y',
    remark: '',
  }));

  const orders: Order[] = [];
  const items: OrderItem[] = [];
  const histories: OrderHistory[] = [];
  let orderSeq = 0;

  for (const customer of customers) {
    for (let n = between(2, 6); n > 0; n--) {
      orderSeq++;
      const month = between(7, 10);
      const day = between(1, 28);
      const orderDate = `2026-${pad(month, 2)}-${pad(day, 2)}`;
      const orderNo = `${orderDate.replace(/-/g, '')}-${pad(orderSeq, 4)}`;
      const status = pick(STATUSES);

      let amount = 0;
      const lineCount = between(1, 5);
      for (let line = 1; line <= lineCount; line++) {
        const [itemCode, itemName, unitPrice] = pick([...ITEMS]);
        const qty = between(1, 20);
        amount += qty * unitPrice;
        items.push({ key: `${orderNo}-${line}`, orderNo, lineNo: line, itemCode, itemName, qty, unitPrice, amount: qty * unitPrice });
      }
      orders.push({
        orderNo,
        customerCode: customer.customerCode,
        customerName: customer.customerName,
        orderDate,
        status,
        itemCount: lineCount,
        amount,
      });

      const steps = ['주문 접수', ...(status !== '접수' ? ['출고 지시'] : []), ...(status === '완료' ? ['배송 완료'] : [])];
      steps.forEach((action, i) =>
        histories.push({
          key: `${orderNo}-h${i + 1}`,
          orderNo,
          seq: i + 1,
          date: `2026-${pad(month, 2)}-${pad(Math.min(28, day + i * 2), 2)}`,
          action,
          userName: pick(CEO_NAMES),
        }),
      );
    }
  }

  orders.sort((a, b) => a.orderDate.localeCompare(b.orderDate) || a.orderNo.localeCompare(b.orderNo));
  return { customers, orders, items, histories };
}

export const SAMPLE = generate();

const inPeriod = (date: string, c: SearchCondition) => (!c.from || date >= c.from) && (!c.to || date <= c.to);

export const searchOrders = (c: SearchCondition) =>
  SAMPLE.orders.filter(
    (o) =>
      inPeriod(o.orderDate, c) &&
      (!c.keyword || o.customerName.includes(c.keyword.trim())) &&
      (!c.status || o.status === c.status),
  );

export const searchCustomers = (customers: Customer[], c: SearchCondition) =>
  customers.filter(
    (cu) => (!c.keyword || cu.customerName.includes(c.keyword.trim())) && (!c.region || cu.region === c.region),
  );

export const ordersOf = (customerCode: string, c: SearchCondition) =>
  SAMPLE.orders.filter(
    (o) => o.customerCode === customerCode && inPeriod(o.orderDate, c) && (!c.status || o.status === c.status),
  );

export const itemsOf = (orderNo: string) => SAMPLE.items.filter((i) => i.orderNo === orderNo);

export const historiesOf = (orderNo: string) => SAMPLE.histories.filter((h) => h.orderNo === orderNo);
