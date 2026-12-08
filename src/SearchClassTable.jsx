/*
 * Copyright 2026 cyj-hashtag
 */

import sortBy from 'lodash/sortBy'
import uniqBy from 'lodash/uniqBy'
import React, { useMemo, useState } from 'react'
import Form from 'react-bootstrap/Form'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger'
import Popover from 'react-bootstrap/Popover'
import { useParams } from 'react-router-dom'

import ClassTable from './ClassTable'
import {
  checkBin,
  dayName,
  filterDataForm,
  parseTimeLocation,
  useLessonConversion,
  useLessonData,
} from './Utils'

const BLOCK_COUNT = 14

function slotKey(day, block) {
  return `${day}-${block}`
}

// Every data row is one weekly session of a class: weekday `xqj`,
// week bitmask `zcd` and period bitmask `cdjc`.
function sessionsOverlap(a, b) {
  return a.xqj === b.xqj && (a.zcd & b.zcd) !== 0 && (a.cdjc & b.cdjc) !== 0
}

// Finds the classes that match the search form but are not in the class table
// yet, the class table lessons each of them clashes with, and the time slots
// (weekday + period) they occupy.
export function buildSearchOverlay(
  lessons,
  filterData,
  lessonConversion,
  selectedLesson
) {
  const matched = new Set(
    filterDataForm(uniqBy(lessons, 'jxbmc'), filterData, lessonConversion).map(
      (lesson) => lesson.jxbmc
    )
  )
  const selectedRows = lessons.filter((lesson) =>
    selectedLesson.has(lesson.jxbmc)
  )

  const candidates = new Map()
  lessons.forEach((row) => {
    if (!matched.has(row.jxbmc) || selectedLesson.has(row.jxbmc)) return
    if (!candidates.has(row.jxbmc)) {
      candidates.set(row.jxbmc, { lesson: row, rows: [], conflicts: [] })
    }
    candidates.get(row.jxbmc).rows.push(row)
  })

  const slots = new Map()
  let freeCount = 0
  let unscheduledCount = 0
  candidates.forEach((candidate) => {
    const conflicts = new Map()
    let placed = false
    candidate.rows.forEach((row) => {
      selectedRows.forEach((selected) => {
        if (sessionsOverlap(row, selected)) {
          conflicts.set(selected.jxbmc, selected)
        }
      })
      const day = Number(row.xqj)
      if (!(day >= 1 && day <= 7) || !row.zcd) return
      for (let block = 1; block <= BLOCK_COUNT; block++) {
        if (checkBin(row.cdjc, block - 1)) {
          const key = slotKey(day, block)
          if (!slots.has(key)) slots.set(key, new Map())
          slots.get(key).set(row.jxbmc, candidate)
          placed = true
        }
      }
    })
    candidate.conflicts = [...conflicts.values()]
    if (!placed) {
      unscheduledCount += 1
    } else if (!candidate.conflicts.length) {
      freeCount += 1
    }
  })

  return {
    slots,
    candidateCount: candidates.size,
    freeCount,
    unscheduledCount,
  }
}

function CandidateItem({ candidate, starred, onAdd, onToggleStar }) {
  const { lesson, conflicts } = candidate
  return (
    <div className='search-slot-item d-flex align-items-start'>
      <div className='flex-grow-1 mr-2 search-slot-item-info'>
        <div>
          <span className='font-weight-bold mr-1'>{lesson.kch}</span>
          <span>{lesson.kcmc}</span>
        </div>
        <div className='text-muted'>
          {lesson.jszc} · {lesson.xf} 学分 · {lesson.kkxy}
        </div>
        {parseTimeLocation(lesson.sksj, lesson.jxdd).map(
          ({ time, location }, idx) => (
            <div className='text-muted' key={idx}>
              {time} {location}
            </div>
          )
        )}
        {conflicts.length ? (
          <div className='text-danger'>
            与{conflicts.map((other) => `「${other.kcmc}」`).join('')}
            时间冲突
          </div>
        ) : null}
      </div>
      <div className='d-flex flex-column flex-shrink-0'>
        <button
          type='button'
          className='btn btn-sm btn-outline-primary mb-1'
          onClick={() => onAdd(lesson.jxbmc)}
        >
          加入课表
        </button>
        <button
          type='button'
          className='btn btn-sm btn-outline-secondary'
          onClick={() => onToggleStar(lesson.jxbmc)}
        >
          {starred ? '取消星标' : '星标'}
        </button>
      </div>
    </div>
  )
}

function SlotCandidates({
  day,
  block,
  candidates,
  starLesson,
  onAdd,
  onToggleStar,
}) {
  const freeCount = candidates.filter((c) => !c.conflicts.length).length
  const popover = (
    <Popover id={`search-slot-${day}-${block}`} className='search-slot-popover'>
      <Popover.Title as='div' className='font-weight-bold'>
        {dayName[day - 1]} 第 {block} 节 · {candidates.length}{' '}
        门课程符合搜索条件
      </Popover.Title>
      <Popover.Content>
        {candidates.map((candidate) => (
          <CandidateItem
            key={candidate.lesson.jxbmc}
            candidate={candidate}
            starred={starLesson.has(candidate.lesson.jxbmc)}
            onAdd={onAdd}
            onToggleStar={onToggleStar}
          />
        ))}
      </Popover.Content>
    </Popover>
  )
  // A render-function child and no fade transition keep react-bootstrap away
  // from findDOMNode, which warns under React.StrictMode.
  return (
    <OverlayTrigger
      trigger='click'
      placement='right'
      flip
      rootClose
      transition={false}
      overlay={popover}
    >
      {({ ref, ...triggerHandlers }) => (
        <button
          ref={ref}
          type='button'
          className={`btn btn-sm btn-block search-slot-button ${
            freeCount ? 'btn-success' : 'btn-outline-secondary'
          }`}
          {...triggerHandlers}
        >
          {freeCount
            ? `${freeCount} 门无冲突`
            : `${candidates.length} 门有冲突`}
        </button>
      )}
    </OverlayTrigger>
  )
}

export default ({
  filterData,
  selectedLesson,
  setSelectedLesson,
  starLesson,
  setStarLesson,
  colorMapping,
}) => {
  const { semester } = useParams()
  const { data: lessons } = useLessonData(semester)
  const { data: lessonConversion } = useLessonConversion()
  const [hideConflicts, setHideConflicts] = useState(false)

  const overlay = useMemo(
    () =>
      lessons
        ? buildSearchOverlay(
            lessons,
            filterData,
            lessonConversion,
            selectedLesson
          )
        : null,
    [lessons, filterData, lessonConversion, selectedLesson]
  )

  const visibleSlots = useMemo(() => {
    const result = new Map()
    let maxDay = 0
    if (overlay) {
      overlay.slots.forEach((entries, key) => {
        const shown = [...entries.values()].filter(
          (candidate) => !hideConflicts || !candidate.conflicts.length
        )
        if (shown.length) {
          result.set(
            key,
            sortBy(shown, [
              (candidate) => (candidate.conflicts.length ? 1 : 0),
              (candidate) => candidate.lesson.kch,
              (candidate) => candidate.lesson.jxbmc,
            ])
          )
          maxDay = Math.max(maxDay, Number(key.split('-')[0]))
        }
      })
    }
    return { slots: result, maxDay }
  }, [overlay, hideConflicts])

  if (!overlay) {
    return (
      <div className='d-flex align-items-center justify-content-center mt-3'>
        <div className='spinner-border spinner-border-sm mr-3 text-muted' />
        <span className='text-muted'>正在加载数据……</span>
      </div>
    )
  }

  const addToClassTable = (jxbmc) => {
    if (!starLesson.has(jxbmc)) {
      setStarLesson(new Set([...starLesson, jxbmc]))
    }
    setSelectedLesson(new Set([...selectedLesson, jxbmc]))
  }

  const toggleStar = (jxbmc) => {
    const set = new Set(starLesson)
    if (set.has(jxbmc)) {
      set.delete(jxbmc)
    } else {
      set.add(jxbmc)
    }
    setStarLesson(set)
  }

  const getSlot = (day, block) => {
    const candidates = visibleSlots.slots.get(slotKey(day, block))
    if (!candidates) return null
    return {
      className: candidates.some((c) => !c.conflicts.length)
        ? 'search-slot-free'
        : '',
      content: (
        <SlotCandidates
          day={day}
          block={block}
          candidates={candidates}
          starLesson={starLesson}
          onAdd={addToClassTable}
          onToggleStar={toggleStar}
        />
      ),
    }
  }

  const { candidateCount, freeCount, unscheduledCount } = overlay

  return (
    <>
      <div className='text-center small mt-3 mb-2'>
        {candidateCount ? (
          <div>
            {candidateCount} 门未排入课表的课程符合搜索条件，其中
            <span className='text-success font-weight-bold mx-1'>
              {freeCount}
            </span>
            门与当前课表没有时间冲突
            {unscheduledCount
              ? `；另有 ${unscheduledCount} 门没有固定上课时间，不在课表中显示`
              : ''}
          </div>
        ) : (
          <div>没有未排入课表的课程符合搜索条件</div>
        )}
        <div className='text-muted'>
          绿色时段有与当前课表不冲突的课程，灰色时段的课程都与已排课程冲突；点击时段中的按钮可查看课程并加入课表。修改搜索条件后，课表会实时更新
        </div>
        {selectedLesson.size ? null : (
          <div className='text-muted'>
            当前课表还没有课程：可以先在「排课」页勾选星标课程，也可以直接从下方时段中加入
          </div>
        )}
        <Form.Check
          custom
          type='checkbox'
          id='search-table-hide-conflicts'
          className='d-inline-block mt-1'
          label='只显示与当前课表无冲突的课程'
          checked={hideConflicts}
          onChange={(e) => setHideConflicts(e.target.checked)}
        />
      </div>
      <ClassTable
        selectedLesson={selectedLesson}
        colorMapping={colorMapping}
        slotOverlay={{ maxDay: visibleSlots.maxDay, getSlot }}
      />
    </>
  )
}
