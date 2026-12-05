// 앱 전체에서 하나만 쓰는 출석 발신함. 저장소는 localStorage('gospel-att-queue').
import { setAttendance } from './api'
import { createOutbox, OUTBOX_STORAGE_KEY, type OutboxStorage } from './outbox'

const browserStorage: OutboxStorage = {
  read: () => {
    try {
      return localStorage.getItem(OUTBOX_STORAGE_KEY)
    } catch {
      return null
    }
  },
  write: (text) => localStorage.setItem(OUTBOX_STORAGE_KEY, text),
}

export const attendanceOutbox = createOutbox({ storage: browserStorage, send: setAttendance })
