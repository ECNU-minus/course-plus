/*
 * Copyright 2026 BetterECNU
 */

import { dayName, parseBin } from './Utils'

export const WAKEUP_CSV_HEADER =
  '\uFEFF课程名称,星期,开始节数,结束节数,老师,地点,周数'

function consecutiveRanges(numbers) {
  const ranges = []
  for (const number of numbers) {
    const lastRange = ranges[ranges.length - 1]
    if (lastRange && lastRange[1] + 1 === number) {
      lastRange[1] = number
    } else {
      ranges.push([number, number])
    }
  }
  return ranges
}

export function formatWakeUpWeeks(weeks) {
  const ranges = consecutiveRanges(weeks)
  const segments = []

  for (let index = 0; index < ranges.length; index++) {
    const [start, end] = ranges[index]
    if (start !== end) {
      segments.push(`${start}-${end}`)
      continue
    }

    let last = start
    while (index + 1 < ranges.length) {
      const [nextStart, nextEnd] = ranges[index + 1]
      if (nextStart !== nextEnd || nextStart !== last + 2) break
      last = nextStart
      index++
    }

    if (last === start) {
      segments.push(String(start))
    } else {
      const parity = start % 2 === 1 ? '单' : '双'
      segments.push(`${start}-${last}${parity}`)
    }
  }

  return segments.join('、')
}

function normalizeText(value) {
  return String(value ?? '')
    .replace(/\r\n?|\n/g, ' ')
    .trim()
}

function getLocation(lesson, day) {
  const times = (lesson.sksj || '').split(';')
  const locations = (lesson.jxdd || '').split(';')
  const weekday = dayName[day - 1]
  const section = `${weekday}第${lesson.skjc}`

  let index = times.indexOf(`${section}{${lesson.qsjsz}}`)
  if (index < 0) index = times.findIndex((time) => time.startsWith(section))
  if (index < 0) index = times.findIndex((time) => time.startsWith(weekday))

  const location = normalizeText(locations[index])
  return location && location !== '数据解析出错' ? location : '无'
}

function escapeCSVCell(value) {
  const cell = String(value)
  return /[,"]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
}

export function generateWakeUpCSV(lessons) {
  const rows = new Set()

  for (const lesson of lessons) {
    const { xqj: day, zcd, cdjc } = lesson
    if (!Number.isInteger(day) || day < 1 || day > 7) continue

    const weeks = formatWakeUpWeeks(parseBin(zcd))
    const periods = consecutiveRanges(parseBin(cdjc))
    if (!weeks || !periods.length) continue

    const courseName = [lesson.kcmc, lesson.kch, lesson.jxbmc]
      .map(normalizeText)
      .find(Boolean)
    if (!courseName) continue

    const teacher = normalizeText(lesson.jszc).replace(/\s*,\s*/g, '、') || '无'
    const location = getLocation(lesson, day)
    for (const [start, end] of periods) {
      const row = [courseName, day, start, end, teacher, location, weeks]
      rows.add(row.map(escapeCSVCell).join(','))
    }
  }

  return [WAKEUP_CSV_HEADER, ...rows].join('\r\n')
}
