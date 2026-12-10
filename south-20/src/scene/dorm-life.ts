import './dorm-life.css'

export type LifeSpot = 'room' | 'laundry' | 'shower' | 'bunk'
export type LifePerformance = 'study' | 'game' | 'washer' | 'washup' | 'shower' | 'sleep' | 'pack' | 'visit'
export type LifeReaction = 'correct' | 'retry' | 'hint' | 'victory' | 'setback' | 'progress' | 'tradeoff' | 'cold' | 'done'
export const showerStages = { arrive: 0, store: 1, enter: 2, undress: 3, water: 4, warm: 5,
  shampoo: 6, lather: 7, rinse: 8, stop: 9, change: 10, exit: 11, retrieve: 12 } as const
type Button = { label: string; run: () => void; primary?: boolean }
type Activity = 'study' | 'game' | 'laundry' | 'washup' | 'shower' | 'sleep' | 'pack' | 'visit'
type Step = { prompt: string; label: string; response: string }

const activities: Record<Activity, { title: string; place: LifeSpot; detail: string }> = {
  game: { title: '双排开黑', place: 'room', detail: '和室友打配合，抓机会推塔' },
  study: { title: '一起写作业', place: 'room', detail: '算两题，可以向室友要提示' },
  laundry: { title: '用洗衣机', place: 'laundry', detail: '投衣、选程序、取衣' },
  washup: { title: '在水池洗漱', place: 'laundry', detail: '刷牙、冲杯、关水' },
  shower: { title: '去淋浴间洗澡', place: 'shower', detail: '调水温、洗头、搓沐浴露、冲洗换衣' },
  sleep: { title: '熄灯上床', place: 'room', detail: '脱鞋爬上铺，拉床帘，盖被子睡觉' },
  pack: { title: '收拾早八书包', place: 'room', detail: '把教材和校园卡装好' },
  visit: { title: '去隔壁宿舍借笔记', place: 'room', detail: '从 307 到 308，借到笔记再走回去' },
}

const questions = [
  { prompt: '匀速走 12 米用了 8 秒，速度是多少？', options: ['1.2 m/s', '1.5 m/s', '2 m/s'], answer: '1.5 m/s', hint: '小陈：把路程除以时间。' },
  { prompt: '以这个速度继续走 6 秒，能走多远？', options: ['4 米', '8 米', '9 米'], answer: '9 米', hint: '小陈：用上一题的速度乘时间。' },
]

export const visitStages = { ready: 0, outward: 1, borrow: 2, home: 3 } as const
export const packStages = { ready: 0, open: 1, book: 2, card: 3, zip: 4 } as const
export const sleepStages = { ready: 0, lightsOut: 1, glassesOff: 2, shoesOff: 3, climbed: 4, curtain: 5, change: 6, cover: 7 } as const
export const washerStages = { arrive: 0, open: 1, load: 2, pour: 3, wash: 4, ready: 5,
  unload: 6, home: 7 } as const

const routines: Record<'washup' | 'shower' | 'sleep' | 'pack' | 'visit', Step[]> = {
  visit: [
    { prompt: '背包留在 307 的衣柜里。308 的同学在宿舍，可以去借笔记。', label: '从 307 走去 308', response: '到 308 了。' },
    { prompt: '同学已经拿出了笔记本。', label: '打招呼，接过笔记本', response: '笔记本借到了。' },
    { prompt: '把借来的笔记带回去。', label: '拿着笔记走回 307', response: '回到 307 了。' },
  ],
  washup: [
    { prompt: '水杯和牙刷已经带来了。', label: '接水刷牙', response: '先刷牙，刷的时候关一下水。' },
    { prompt: '水杯还在池边。', label: '冲杯并关紧水龙头', response: '洗漱好了，可以把水杯带回去。' },
  ],
  shower: [
    { prompt: '挎包留在宿舍，长椅可以放外套。', label: '脱下外套，放到长椅上', response: '外套放好了。' },
    { prompt: '拿上干净衣服进隔间。', label: '拉开帘子，走进隔间', response: '进来后把帘子拉好了。' },
    { prompt: '帘子关好了。', label: '脱下衣服挂好', response: '衣服挂在隔间里。' },
    { prompt: '把校园卡插进左侧卡槽。', label: '插入校园卡', response: '卡槽亮了，花洒已经出水。' },
    { prompt: '先试试水温。', label: '往暖调一点', response: '水温合适了。' },
    { prompt: '洗发水在置物篮里，先站到水流旁边。', label: '用洗发水揉出泡沫', response: '洗发水揉开了。' },
    { prompt: '沐浴露也在置物篮里。', label: '涂沐浴露并揉出泡沫', response: '沐浴露搓开了，可以冲洗了。' },
    { prompt: '回到花洒下，把头发和身上的泡沫冲掉。', label: '冲掉泡沫', response: '冲干净了，毛巾挂在右边。' },
    { prompt: '冲洗完了，把校园卡取出来。', label: '拔出校园卡，停水', response: '卡收好了，水也停了。' },
    { prompt: '毛巾和干净衣服都挂在隔间里。', label: '用毛巾擦干，换上干净衣服', response: '擦干了，干净衣服也换好了。' },
    { prompt: '换好衣服就可以出来了。', label: '拉开帘子走出去', response: '外套还在长椅上。' },
    { prompt: '回长椅边拿外套。', label: '穿上外套', response: '外套穿好了。' },
  ],
  sleep: [
    { prompt: '阿周：还看书吗？我要关顶灯啦。', label: '和室友说晚安，关顶灯', response: '小陈：晚安，空调遥控器在门边。' },
    { prompt: '顶灯已经关了，先把眼镜摘下来。', label: '摘下眼镜放到桌上', response: '眼镜放在桌上了。' },
    { prompt: '去床梯旁脱鞋。', label: '脱鞋，放到床梯旁', response: '鞋放好了。' },
    { prompt: '鞋已经放在床梯旁，可以上床了。', label: '爬梯上床', response: '在上铺坐稳了。' },
    { prompt: '床帘还敞着。', label: '拉上床帘', response: '床帘拉好了。' },
    { prompt: '把外衣脱下来，叠在床边。', label: '脱掉外衣', response: '外衣叠好了。' },
    { prompt: '被子在床尾。', label: '躺下盖被子', response: '被子盖好了，晚安。' },
  ],
  pack: [
    { prompt: '明天早八是数学课。', label: '打开书包主袋', response: '主袋打开了。' },
    { prompt: '数学课本在桌上。', label: '把课本放进主袋', response: '课本装好了。' },
    { prompt: '进楼和出门还要用校园卡。', label: '把校园卡放进外袋', response: '校园卡放进外袋了。' },
    { prompt: '拉好外袋拉链，明早刷卡时就能直接拿。', label: '拉好外袋拉链', response: '明早提包就能走。' },
  ],
}

const matches = [
  {
    map: '河道',
    signal: '阿周：对面两个人在河道，我能绕边，你先别上。',
    choices: [
      { label: '等室友绕后再进场', tower: 1, health: 0, reply: '小陈：等你到位。阿周：好，现在夹击，顺手磨掉一格塔。' },
      { label: '独自冲进河道', tower: 0, health: 1, reply: '阿周：我还没到，你被两个人堵住了，先撤。' },
      { label: '退到塔下补状态', tower: 0, health: 0, reply: '小陈：先稳一轮。阿周：行，不过这波推塔机会过去了。' },
    ],
  },
  {
    map: '边路',
    signal: '小陈：兵线进塔了。阿周：我挡住对手，你点塔。',
    choices: [
      { label: '跟兵线一起点塔', tower: 1, health: 0, reply: '阿周：我把人拦下了。小陈：塔又掉一格。' },
      { label: '丢下兵线去追人', tower: 0, health: 1, reply: '小陈：别追，兵线被清了，回头守住。' },
      { label: '顶着塔伤继续压', tower: 1, health: 1, reply: '阿周：塔打下了一格，你也掉了一格状态。' },
    ],
  },
  {
    map: '塔前',
    signal: '阿周：对手交完技能了，我先控住，你跟输出。',
    choices: [
      { label: '等控制命中再跟技能', tower: 1, health: 0, reply: '小陈：接上了！阿周：这波配合打成了，拆塔。' },
      { label: '提前把技能全交掉', tower: 0, health: 1, reply: '小陈：技能空了。阿周：先拉开，我们还有机会。' },
      { label: '绕开团战清兵', tower: 0, health: 0, reply: '阿周：线是清了，塔还没动。' },
    ],
  },
  {
    map: '最后一波',
    signal: '小陈：兵线又到了。阿周：一起推，打完这把就收手机。',
    choices: [
      { label: '跟室友一起推塔', tower: 1, health: 0, reply: '小陈：我点塔。阿周：我帮你挡人。' },
      { label: '分头追击', tower: 0, health: 1, reply: '阿周：我们被分开了，这波没能碰到塔。' },
    ],
  },
]

const washSeconds = { quick: 35, standard: 65 }

export function installDormLife(actions: {
  show: (spot: LifeSpot, lightsOut: boolean) => void
  perform: (activity?: LifePerformance, stage?: number, responding?: boolean, revision?: number,
    onRendered?: () => void, cooler?: boolean, reaction?: LifeReaction) => void
  close: () => void
}) {
  const indexToggle = document.querySelector<HTMLButtonElement>('#index-toggle')!
  const indexPanel = document.querySelector<HTMLElement>('#model-index')!
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.textContent = '宿舍生活'
  toggle.setAttribute('aria-controls', 'dorm-life')
  toggle.setAttribute('aria-expanded', 'false')
  indexToggle.before(toggle)

  const panel = document.createElement('section')
  panel.id = 'dorm-life'
  panel.hidden = true
  panel.setAttribute('aria-labelledby', 'life-title')
  panel.innerHTML = `
    <div class="life-heading">
      <h2 id="life-title" tabindex="-1">宿舍活动</h2>
      <button type="button" data-life-back hidden>返回活动列表</button>
      <button type="button" data-life-exit>关闭</button>
    </div>
    <div class="life-menu" data-life-menu></div>
    <p class="life-score" data-life-score aria-live="polite" hidden></p>
    <p class="life-summary" data-life-summary></p>
    <p class="life-message" data-life-message role="status"></p>
    <div class="life-actions" role="group" aria-label="活动操作" data-life-actions></div>
  `
  document.body.append(panel)
  const title = panel.querySelector<HTMLElement>('#life-title')!
  const back = panel.querySelector<HTMLButtonElement>('[data-life-back]')!
  const exit = panel.querySelector<HTMLButtonElement>('[data-life-exit]')!
  const menu = panel.querySelector<HTMLElement>('[data-life-menu]')!
  const score = panel.querySelector<HTMLElement>('[data-life-score]')!
  const summary = panel.querySelector<HTMLElement>('[data-life-summary]')!
  const message = panel.querySelector<HTMLElement>('[data-life-message]')!
  const choices = panel.querySelector<HTMLElement>('[data-life-actions]')!

  let active: Activity | undefined
  let step = 0
  let result = ''
  let feedback = ''
  let health = 3
  let tower = 3
  let revision = 0
  let timer: number | undefined
  let routineInProgress = ''
  let completeAction: (() => void) | undefined
  let cooler = false
  let reaction: LifeReaction | undefined
  let indexWasOpen = false

  function stopTimer() {
    window.clearInterval(timer)
    timer = undefined
    routineInProgress = ''
    completeAction = undefined
    cooler = false
    reaction = undefined
  }

  function activate(next?: Activity) {
    stopTimer()
    active = next
    step = 0
    health = 3
    tower = 3
    result = ''
    feedback = ''
    actions.perform()
    actions.show(next ? activities[next].place : 'room', false)
    render()
    title.focus()
  }

  function finish(text: string) {
    result = text
    render()
  }

  function advance(text = '') {
    step += 1
    feedback = text
    render()
  }

  function playAction(label: string, stage: number, done: () => void,
    options: { cool?: boolean; reaction?: LifeReaction } = {}) {
    step = stage
    routineInProgress = label
    feedback = ''
    cooler = options.cool ?? false
    reaction = options.reaction
    const complete = () => {
      if (completeAction !== complete) return
      completeAction = undefined
      routineInProgress = ''
      done()
    }
    completeAction = complete
    render()
  }

  function studyButtons() {
    summary.textContent = questions[step].prompt
    return [
      ...questions[step].options.map((answer) => ({
        label: answer,
        run: () => playAction('室友正在看答案', step, () => {
          if (answer !== questions[step].answer) {
            feedback = '阿周：再算一遍吧，卡住的话问问小陈。'
            render()
          } else if (step + 1 === questions.length) {
            feedback = '小陈：对了，两题都对上了。'
            finish('作业完成')
          } else advance('阿周：第一题对了，这个结果下一题还会用到。')
        }, { reaction: answer === questions[step].answer ? 'correct' : 'retry' }),
      })),
      { label: '问室友一个提示', run: () => playAction('室友正在指给你看', step, () => {
        feedback = questions[step].hint
        render()
      }, { reaction: 'hint' }) },
    ]
  }

  function gameButtons(): Button[] {
    if (step === 0) {
      summary.textContent = '阿周：上号吗？双排一把，跟着兵线推塔。'
      return [{ label: '接受邀请，开始双排', primary: true,
        run: () => playAction('两位室友拿起手机', step, () => advance('小陈：来了，我跟你打配合。')) }]
    }
    const round = matches[step - 1]
    summary.textContent = `第 ${step} 波 · ${round.map}｜${round.signal}`
    return round.choices.map((choice) => {
      const nextTower = Math.max(0, tower - choice.tower)
      const nextHealth = health - choice.health
      const finished = nextTower === 0 || nextHealth === 0 || step === matches.length
      const reaction: LifeReaction | undefined = nextTower === 0 ? 'victory'
        : finished ? 'setback' : choice.tower && choice.health ? 'tradeoff'
          : choice.health ? 'setback' : choice.tower ? 'progress' : undefined
      return {
        label: choice.label,
        run: () => playAction('室友正在配合操作', step, () => {
          tower = nextTower
          health = nextHealth
          if (finished) {
            feedback = choice.reply
            finish(tower === 0 ? '胜利 · 两人合力拆掉了防御塔' : '本局结束 · 没有拆掉防御塔')
          } else advance(choice.reply)
        }, { reaction }),
      }
    })
  }

  function startWash(seconds: number) {
    const deadline = performance.now() + seconds * 1000
    feedback = '阿周：机器开始转了，洗好后我帮你扶着篮子。'
    render()
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
      summary.textContent = `洗衣中 · 还剩 ${remaining} 秒`
      if (remaining === 0) {
        stopTimer()
        advance('洗衣机响了一声，可以开门取衣了。')
      }
    }
    timer = window.setInterval(tick, 250)
    tick()
  }

  function laundryButtons(): Button[] {
    const stages = [
      ['挎包留在宿舍，洗衣机空闲。', '打开洗衣机门'],
      ['机门已打开。', '放入衣物'],
      ['衣服放进去了。', '倒入少量洗衣液并关门'],
    ]
    if (step < stages.length) {
      const [prompt, label] = stages[step]
      summary.textContent = prompt
      return [{ label, run: () => playAction(label, step + 1, render), primary: true }]
    }
    if (step === washerStages.pour) {
      summary.textContent = '阿周：就几件衣服，快洗就行，厚衣服可以选标准洗。'
      return [
        { label: `快洗 · ${washSeconds.quick} 秒`, primary: true,
          run: () => playAction('选择快洗并启动', washerStages.wash, () => startWash(washSeconds.quick)) },
        { label: `标准洗 · ${washSeconds.standard} 秒`,
          run: () => playAction('选择标准洗并启动', washerStages.wash, () => startWash(washSeconds.standard)) },
      ]
    }
    if (step === washerStages.wash) return []
    if (step === washerStages.unload) {
      summary.textContent = '衣服已经放进篮子，可以回宿舍了。'
      return [{ label: '回宿舍', primary: true,
        run: () => playAction('从洗衣间走回 307', washerStages.home, () => finish('洗完衣服，回到 307 了'), { reaction: 'done' }) }]
    }
    summary.textContent = '洗衣完成，带来的篮子就在旁边。'
    return [{ label: '开门取衣，装进篮子', primary: true,
      run: () => playAction('打开机门并取出衣物', washerStages.unload, render) }]
  }

  function routineButtons(activity: keyof typeof routines): Button[] {
    const routine = routines[activity]
    const item = routine[step]
    summary.textContent = item.prompt
    const buttons: Button[] = [{
      label: item.label,
      primary: true,
      run: () => {
        if (activity === 'sleep') {
          if (step === sleepStages.ready) actions.show('room', true)
          if (step === sleepStages.shoesOff) actions.show('bunk', true)
        }
        playAction(item.label, step + 1, () => {
          feedback = item.response
          if (step === routine.length) finish(activity === 'sleep' ? '已躺下休息' : activity === 'pack' ? '书包已收好' : '完成')
          else render()
        }, { reaction: activity === 'shower' && step + 1 === showerStages.water ? 'cold'
          : step + 1 === routine.length ? 'done' : undefined })
      },
    }]
    if (activity === 'shower' && step === showerStages.water) {
      buttons.push({ label: '往凉调一点', run: () => playAction('正在调低水温', step, () => {
        feedback = '水更凉了，试试往暖调。'
        render()
      }, { cool: true, reaction: 'cold' }) })
    }
    return buttons
  }

  function render() {
    title.textContent = active ? activities[active].title : '宿舍活动'
    back.hidden = !active
    exit.hidden = Boolean(active)
    menu.hidden = Boolean(active)
    const setText = (element: HTMLElement, value: string) => {
      if (element.textContent !== value) element.textContent = value
    }
    score.hidden = active !== 'game' || step === 0
    setText(score, score.hidden ? '' : `我方状态 ${health} / 3　·　对方塔 ${tower} / 3`)
    setText(message, feedback)
    summary.textContent = result
    actions.perform(active === 'laundry' ? 'washer' : active, step, Boolean(completeAction), revision, completeAction, cooler, reaction)
    panel.toggleAttribute('data-playing', Boolean(completeAction))

    let buttons: Button[] = []
    if (routineInProgress) {
      summary.textContent = routineInProgress + '…'
    } else if (active) {
      if (result) buttons = [{ label: '再来一次', run: () => activate(active), primary: true }]
      else if (active === 'game') buttons = gameButtons()
      else if (active === 'study') buttons = studyButtons()
      else if (active === 'laundry') buttons = laundryButtons()
      else buttons = routineButtons(active)
    }

    const focused = choices.contains(document.activeElement)
    const activeLabel = document.activeElement?.textContent
    const elements = buttons.map(({ label, run, primary }) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      if (primary) button.classList.add('primary')
      button.addEventListener('click', () => { revision += 1; run() })
      return button
    })
    choices.replaceChildren(...elements)
    if (focused) (completeAction ? back : elements.find((button) => button.textContent === activeLabel) ?? elements[0] ?? title).focus()
  }

  for (const [id, activity] of Object.entries(activities)) {
    const button = document.createElement('button')
    button.type = 'button'
    const label = document.createElement('strong')
    label.textContent = activity.title
    const detail = document.createElement('span')
    detail.textContent = activity.detail
    button.append(label, detail)
    button.addEventListener('click', () => activate(id as Activity))
    menu.append(button)
  }

  function close() {
    stopTimer()
    panel.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
    indexToggle.hidden = false
    indexPanel.hidden = !indexWasOpen
    indexToggle.setAttribute('aria-expanded', String(indexWasOpen))
    actions.perform()
    actions.close()
    toggle.focus()
  }

  toggle.addEventListener('click', () => {
    if (!panel.hidden) {
      close()
      return
    }
    indexWasOpen = !indexPanel.hidden
    indexToggle.hidden = true
    indexPanel.hidden = true
    panel.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
    activate()
  })
  back.addEventListener('click', () => activate())
  exit.addEventListener('click', close)
  panel.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    if (active) activate()
    else close()
  })
}
