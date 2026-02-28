// pages/index/index.js
const app = getApp()

// MiniMax API Key (you need to provide this)
const API_KEY = "sk-api-t3NvNNPlbsqIFLbqGrhlwMNTzUyPk2fqbGEg25SWSNSjgUPb9bl797i8tf53yqZfFAbwFxL9-89ioQ2U0vpWk_MR3gsDPXWHRBM_EaKCCmjEZL6GduxIn0k"

Page({
  data: {
    stage: 1,
    tag: '',
    tagDesc: '',
    question: '',
    charCount: 0,
    canProceed: false,
    isShaking: false,
    lotResult: '',
    lotClass: '',
    loadingText: '正在解读你的语言频率...',
    result: null,
    ctaText: '领取专属破局方案'
  },
  
  // Stage 1: Select Tag
  selectTag(e) {
    const { tag, desc } = e.currentTarget.dataset
    this.setData({
      tag,
      tagDesc: desc,
      stage: 2
    })
  },
  
  // Stage 2: Input Question
  onInput(e) {
    const question = e.detail.value
    this.setData({
      question,
      charCount: question.length,
      canProceed: question.length >= 10
    })
  },
  
  goToRitual() {
    if (!this.data.canProceed) return
    this.setData({ stage: 3 })
  },
  
  // Stage 3: Shake Device
  shakeDevice() {
    if (this.data.isShaking) return
    
    this.setData({ isShaking: true })
    
    // Vibration
    wx.vibrateShort({ type: 'heavy' })
    
    // Calculate deterministic lot based on question hash
    const lot = this.getDeterministicLot(this.data.question)
    
    setTimeout(() => {
      this.setData({ 
        isShaking: false,
        lotResult: lot,
        stage: 4 
      })
      this.callAI()
    }, 1500)
  },
  
  getDeterministicLot(text) {
    let hash = 0
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i)
      hash |= 0
    }
    hash = Math.abs(hash)
    const lots = ['上上籤', '上籤', '中籤', '下籤']
    return lots[hash % 4]
  },
  
  // Stage 4: Call AI
  async callAI() {
    const loadingTexts = [
      '正在解析你的语言频率...',
      '正在检索共时性信号...',
      '正在读取底层命盘参数...',
      '命运的回响即将显现...'
    ]
    
    let textIdx = 0
    const interval = setInterval(() => {
      textIdx = (textIdx + 1) % loadingTexts.length
      this.setData({ loadingText: loadingTexts[textIdx] })
    }, 2000)
    
    try {
      // Try MiniMax AI
      const result = await this.generateWithAI(this.data.tag, this.data.question, this.data.lotResult)
      clearInterval(interval)
      this.showResult(result)
    } catch (e) {
      clearInterval(interval)
      // Fallback to local response
      this.showResult(this.getFallbackResponse(this.data.tag, this.data.lotResult))
    }
  },
  
  async generateWithAI(tag, question, lot) {
    const prompt = `
      你是一个充满文艺感，神秘感、带有点心理学和命理学深度的「命运解读者」。
      用户目前的状态标签是：【${tag}】
      用户内心的困惑是：${question}
      用户抽到的命运籤位是：【${lot}】
      
      请用「共时性」和「高级隐喻」的手法，写出一段回应。
      语言风格：类似王家卫电影台词或《答案之书》，字字珠玑，直击灵魂。繁体中文。
      
      请严格返回 JSON 格式，只需纯 JSON，包含三个字段：
      {
        "resonance": "境遇映射（约100字）",
        "warning": "要注意的事（约80字）",
        "solution": "化解之法（约80字）"
      }
    `
    
    return new Promise((resolve, reject) => {
      wx.request({
        url: 'https://api.minimax.chat/v1/text/chatcompletion_v2',
        method: 'POST',
        header: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        data: {
          model: "MiniMax-M2.5",
          messages: [{ role: "user", content: prompt }]
        },
        success: (res) => {
          try {
            const content = res.data.choices[0].message.content
            resolve(JSON.parse(content))
          } catch(e) {
            reject(e)
          }
        },
        fail: reject
      })
    })
  },
  
  getFallbackResponse(tag, lot) {
    if (tag === '繫') {
      return {
        resonance: '你所留戀的并非那个特定的影子，而是那段时光里闪闪发光的自己。那条隐形的线，一头连着回忆，一头勒着你的呼吸。',
        warning: '留意那些重复出现的梦境或潮湿的天气。这是你内心深处「拒绝告别」的实体化。',
        solution: '你需要一次「能量切断」的仪式。这不是遗忘，而是归还。寻找能为你斩断乱麻的引路人。'
      }
    } else if (tag === '滯') {
      return {
        resonance: '你正处于一场缓慢的「换季」中。目前的困顿并非能力缺失，而是环境的容器已装不下你的能量。',
        warning: '请留意那些「过于廉价的舒适」。当你在熟悉的节奏中感到安全时，正是你的灵魂最容易生锈的时刻。',
        solution: '破局点不在于「跳」，而在于「断」。你目前的磁场需要一次冷冽的修剪。'
      }
    } else {
      return {
        resonance: '你的身体与意志是一台过载的接收器，收纳了太多不属于你的杂讯。那些莫名的不安，是细胞在请求「着陆」。',
        warning: '留意你对「数字」或「清单」的偏执。当你试图掌控一切细节时，你正失去对生命大趋势的感应。',
        solution: '解决之道不在于向外求索，而在于「定」。你的命盘中有一股被忽视的守护能量尚未激活。'
      }
    }
  },
  
  showResult(result) {
    const isBad = this.data.lotResult.includes('下') || this.data.lotResult.includes('中')
    
    this.setData({
      stage: 5,
      result,
      lotClass: isBad ? 'bad' : 'good',
      ctaText: isBad ? '领取专属「破局」方案' : '如何延续好运？查看守护建议'
    })
  },
  
  redirectToPaid() {
    wx.showToast({
      title: '即将跳转...',
      icon: 'none'
    })
  },
  
  resetApp() {
    this.setData({
      stage: 1,
      tag: '',
      tagDesc: '',
      question: '',
      charCount: 0,
      canProceed: false,
      lotResult: '',
      result: null
    })
  }
})
