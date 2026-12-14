/**
 * Bước Soạn hàng của phiên kho (`StagingStepView`): câu chỉ mobile cần, ngoài nhánh `warehouse` chép từ web — tên đọc được của nút báo
 * thiếu trên từng dòng kiện.
 */
import type { Dictionary } from '../types'
import type { warehouseStaging as source } from '../vi/warehouseStaging'

export const warehouseStaging = {
  reportShortageFor: 'Report missing {id}',
  scanStop: 'Stage the stop',
  scanStopTitle: 'Stage every package of a stop',
  scanStopDescription: 'Scan or type one label of a delivery stop to stage every remaining package of that stop. Staged {done} / {total} packages.',
  stopStaged: 'Staged {count} packages of stop {stop}. {leftover} packages remain at other stops.',
  stopStagedDone: 'Staged every {count} packages of stop {stop} — none left to stage.',
  stopAlreadyDone: 'Stop {stop} is already fully staged. {leftover} packages remain at other stops.',
  missingLabel: 'Package {id} has no system code or QR to verify the rest of the stop. Nothing further was recorded.',
} satisfies Dictionary<typeof source>
