/*
 * Copyright 2025 SJTU-Geek
 * Copyright 2020-2025 SJTU-Plus
 *
 * ----------------------------------------------------------------
 * Modified by cyj-hashtag on 2026-12-08
 * Changes:
 * - feat: 支持在课表的时段格子中叠加额外内容（用于搜索结果与课表联动）
 *
 * Copyright 2025 ECNU-minus
 * ----------------------------------------------------------------
 */

import range from 'lodash/range'
import React from 'react'
import { useParams } from 'react-router-dom'

import ClassBlock from './ClassBlock'
import { dayName, useLessonData } from './Utils'

// slotOverlay (optional) adds content on top of the time slots:
//   maxDay: the last weekday that has overlay content (> 5 shows the weekend)
//   getSlot(day, block): { className, content } for that slot, or null
export default ({ selectedLesson, colorMapping, slotOverlay }) => {
  const { semester } = useParams()
  const { data: lessons } = useLessonData(semester)
  if (lessons) {
    const selectedLessonObjects = lessons.filter((lesson) =>
      selectedLesson.has(lesson.jxbmc)
    )
    let colMax = 5
    selectedLessonObjects.forEach((lesson) => {
      if (lesson.xqj > 5) {
        colMax = 7
      }
    })
    if (slotOverlay && slotOverlay.maxDay > 5) {
      colMax = 7
    }
    const allCol = range(1, colMax + 1)
    return (
      <div className='classtable-wrapper'>
        <table className='table classtable-table mb-0'>
          <thead>
            <tr>
              <th scope='col' className='classtable-first-col'>
                #
              </th>
              {allCol.map((n, lessonCol) => (
                <th scope='col' key={lessonCol} className='classtable-col'>
                  {dayName[lessonCol]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {range(1, 15).map((lessonRow) => (
              <tr v-for='lessonRow in 14' key={lessonRow}>
                <th scope='row' className='classtable-first-col p-1'>
                  {lessonRow}
                </th>
                {allCol.map((lessonCol) => {
                  const slot = slotOverlay
                    ? slotOverlay.getSlot(lessonCol, lessonRow)
                    : null
                  return (
                    <td
                      scope='col'
                      key={lessonCol}
                      className={
                        slot && slot.className ? `p-1 ${slot.className}` : 'p-1'
                      }
                    >
                      {slot ? slot.content : null}
                      <ClassBlock
                        day={lessonCol}
                        block={lessonRow}
                        selectedLesson={selectedLessonObjects}
                        colorMapping={colorMapping}
                      ></ClassBlock>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  } else {
    return <div></div>
  }
}
