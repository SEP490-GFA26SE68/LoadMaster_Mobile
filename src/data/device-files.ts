import { Platform } from 'react-native'

import { hasNativeModule } from '@/lib/native-module'

/*
 * Kho tệp JSON nhỏ trong thư mục riêng của app (gỡ app là mất, app khác không đọc được): bản sao dữ liệu để xem khi mất mạng và việc chờ
 * gửi của tài xế. Đọc ghi **đồng bộ** — tệp nhỏ, và việc vừa bấm phải nằm trên máy trước khi màn nói đã giữ. Không có module tệp (web,
 * dev client cũ) thì giữ trong bộ nhớ: đóng app là mất.
 */

type FileSystem = typeof import('expo-file-system')

export type DeviceFiles = {
  /** Tên tệp của một thư mục, theo thứ tự tên. */
  readonly list: (folder: string) => readonly string[]
  /** Giá trị đã ghi; không có, hoặc tệp hỏng, là `undefined`. */
  readonly read: (folder: string, name: string) => unknown
  /** `false`: máy không ghi được (hết chỗ). */
  readonly write: (folder: string, name: string, value: unknown) => boolean
  readonly remove: (folder: string, name: string) => void
  /** Xoá một thư mục cùng mọi thư mục con. */
  readonly clear: (folder: string) => void
}

export function memoryFiles(): DeviceFiles {
  const stored = new Map<string, string>()
  return {
    list: (folder) =>
      [...stored.keys()]
        .filter((path) => path.startsWith(`${folder}/`))
        .map((path) => path.slice(folder.length + 1))
        .sort(),
    read: (folder, name) => parsed(stored.get(`${folder}/${name}`)),
    write: (folder, name, value) => {
      stored.set(`${folder}/${name}`, JSON.stringify(value))
      return true
    },
    remove: (folder, name) => void stored.delete(`${folder}/${name}`),
    clear: (folder) => {
      for (const path of [...stored.keys()]) if (path.startsWith(`${folder}/`)) stored.delete(path)
    },
  }
}

function parsed(text: string | undefined): unknown {
  if (text === undefined) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

/** Mọi tệp nằm dưới một thư mục của app trong bộ nhớ máy. */
const ROOT = 'loadmaster'
const EXTENSION = '.json'

function expoFiles({ Directory, File, Paths }: FileSystem): DeviceFiles {
  const directory = (folder: string) => new Directory(Paths.document, ROOT, ...folder.split('/'))
  const file = (folder: string, name: string) => new File(directory(folder), `${name}${EXTENSION}`)
  return {
    list: (folder) => {
      const found = directory(folder)
      if (!found.exists) return []
      return found
        .list()
        .filter((entry) => entry instanceof File && entry.name.endsWith(EXTENSION))
        .map((entry) => entry.name.slice(0, -EXTENSION.length))
        .sort()
    },
    read: (folder, name) => {
      const found = file(folder, name)
      return found.exists ? parsed(found.textSync()) : undefined
    },
    write: (folder, name, value) => {
      try {
        directory(folder).create({ intermediates: true, idempotent: true })
        const target = file(folder, name)
        target.create({ overwrite: true })
        target.write(JSON.stringify(value))
        return true
      } catch {
        return false
      }
    },
    remove: (folder, name) => {
      const found = file(folder, name)
      if (found.exists) found.delete()
    },
    clear: (folder) => {
      const found = directory(folder)
      if (found.exists) found.delete()
    },
  }
}

/** Đọc, xoá tệp hỏng thì coi như không có tệp: kho này chỉ giữ bản sao và việc chờ gửi, màn không bao giờ vỡ vì nó. */
function guarded(files: DeviceFiles): DeviceFiles {
  const safely = <T>(run: () => T, otherwise: T): T => {
    try {
      return run()
    } catch {
      return otherwise
    }
  }
  return {
    list: (folder) => safely(() => files.list(folder), []),
    read: (folder, name) => safely(() => files.read(folder, name), undefined),
    write: files.write,
    remove: (folder, name) => safely(() => files.remove(folder, name), undefined),
    clear: (folder) => safely(() => files.clear(folder), undefined),
  }
}

let shared: DeviceFiles | undefined

/** Kho tệp của máy này. */
export function deviceFiles(): DeviceFiles {
  shared ??= Platform.OS === 'web' || !hasNativeModule('FileSystem') ? memoryFiles() : guarded(expoFiles(loadFileSystem()))
  return shared
}

function loadFileSystem(): FileSystem {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- gói ném lúc tải khi bản cài thiếu phần native
  return require('expo-file-system') as FileSystem
}
