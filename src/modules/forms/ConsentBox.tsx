import { retentionText } from './eventRules'

/** 개인정보 수집·이용 안내. 동의 체크박스는 호출하는 쪽에서 붙인다. */
export function ConsentBox() {
  return (
    <section className="card consent" aria-label="개인정보 수집·이용 안내">
      <h2>개인정보 수집·이용 안내</h2>
      <dl>
        <dt>목적</dt>
        <dd>행사 운영(참가 인원 파악, 차량·좌석 배정, 연락)</dd>
        <dt>항목</dt>
        <dd>소속 교구, 이름, 신청 질문에 대한 응답</dd>
        <dt>보유 기간</dt>
        <dd>{retentionText()}</dd>
        <dt>동의 거부</dt>
        <dd>동의하지 않을 권리가 있어요. 다만 동의하지 않으면 신청할 수 없어요.</dd>
      </dl>
    </section>
  )
}
