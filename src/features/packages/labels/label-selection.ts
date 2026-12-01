import { MAX_LABELS } from '../packages-model'

/** Chọn hay bỏ chọn một kiện để in nhãn; đã đủ một lần in thì giữ nguyên (trả lại đúng mảng cũ). */
export function toggleSelected(selected: readonly string[], id: string): readonly string[] {
  if (selected.includes(id)) return selected.filter((other) => other !== id)
  return selected.length >= MAX_LABELS ? selected : [...selected, id]
}
