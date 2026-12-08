/*
 * Copyright 2026 cyj-hashtag
 */

import React from 'react'
import Button from 'react-bootstrap/Button'
import ButtonGroup from 'react-bootstrap/ButtonGroup'

import LessonList from './LessonList'
import SearchClassTable from './SearchClassTable'

const views = [
  { key: 'list', text: '列表', title: '以列表显示搜索结果' },
  {
    key: 'table',
    text: '课表',
    title: '在当前课表中标出符合搜索条件的课程所在时段',
  },
]

export default ({
  view,
  setView,
  filterData,
  starLesson,
  setStarLesson,
  selectedLesson,
  setSelectedLesson,
  colorMapping,
}) => (
  <>
    <div className='d-flex justify-content-center mt-3'>
      <ButtonGroup size='sm'>
        {views.map(({ key, text, title }) => (
          <Button
            key={key}
            title={title}
            variant={view === key ? 'primary' : 'outline-primary'}
            onClick={() => setView(key)}
          >
            {text}
          </Button>
        ))}
      </ButtonGroup>
    </div>
    {view === 'table' ? (
      <SearchClassTable
        filterData={filterData}
        selectedLesson={selectedLesson}
        setSelectedLesson={setSelectedLesson}
        starLesson={starLesson}
        setStarLesson={setStarLesson}
        colorMapping={colorMapping}
      />
    ) : (
      <LessonList
        filterData={filterData}
        state={starLesson}
        setState={setStarLesson}
      />
    )}
  </>
)
