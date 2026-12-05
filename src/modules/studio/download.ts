// 브라우저 다운로드. 임시 링크를 눌렀다가 바로 치운다.
const REVOKE_DELAY_MS = 1000

export function downloadUrl(url: string, fileName: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  downloadUrl(url, fileName)
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}
