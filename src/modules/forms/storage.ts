// 같은 기기에서 다시 열었을 때 "이미 신청했어요" 를 보여 주려고 수정 토큰을 기기에 남긴다.
// 사생활 보호 모드 등으로 저장소가 막혀도 신청 자체는 되어야 하므로 전부 try/catch.
export function storageKey(eventId: string): string {
  return `gospel-reg-${eventId}`
}

export function loadStoredToken(eventId: string): string | null {
  try {
    return localStorage.getItem(storageKey(eventId))
  } catch {
    return null
  }
}

export function saveStoredToken(eventId: string, token: string): void {
  try {
    localStorage.setItem(storageKey(eventId), token)
  } catch {
    // 저장 실패는 무시한다. 수정 링크는 완료 화면에도 보여 준다.
  }
}

export function clearStoredToken(eventId: string): void {
  try {
    localStorage.removeItem(storageKey(eventId))
  } catch {
    // 지우기 실패도 무시한다.
  }
}
