// === Global Variables ===
const calculator = document.querySelector('#calculator')
const display = calculator.querySelector('#display span')
const subDisplay = calculator.querySelector('#sub-display span')

// Mode tracking
let currentMode = 'standard'
let angleMode = 'deg'

// Standard mode variables
let standardMemory = {
  firstNumber: null,
  operator: null,
  modValue: null,
  previousKeyType: null
}

// Scientific mode variables
let scientificMemory = {
  firstNumber: null,
  operator: null,
  modValue: null,
  previousKeyType: null,
  waitingForSecondOperand: false
}

// Base conversion variables
let baseMemory = {
  currentBase: 'dec',
  value: 0
}

// Converter variables
let converterMemory = {
  category: 'temperature',
  fromUnit: 'celsius',
  toUnit: 'fahrenheit',
  inputValue: '0',
  percentageValue: 20
}

// Backspace repeat variables
let backspaceTimer = null
let backspaceInterval = null
const BACKSPACE_DELAY = 500
const BACKSPACE_INTERVAL = 50

// === Constants ===
const PI = Math.PI
const E = Math.E

// === Unit Conversion Data ===
const UNIT_CONVERSIONS = {
  temperature: {
    units: [
      { value: 'celsius', label: '摄氏度 (°C)' },
      { value: 'fahrenheit', label: '华氏度 (°F)' },
      { value: 'kelvin', label: '开尔文 (K)' }
    ],
    convert: (value, from, to) => {
      let celsius
      switch (from) {
        case 'celsius': celsius = value; break
        case 'fahrenheit': celsius = (value - 32) * 5 / 9; break
        case 'kelvin': celsius = value - 273.15; break
        default: celsius = value
      }
      switch (to) {
        case 'celsius': return celsius
        case 'fahrenheit': return celsius * 9 / 5 + 32
        case 'kelvin': return celsius + 273.15
        default: return celsius
      }
    }
  },
  length: {
    units: [
      { value: 'meter', label: '米 (m)' },
      { value: 'kilometer', label: '千米 (km)' },
      { value: 'centimeter', label: '厘米 (cm)' },
      { value: 'millimeter', label: '毫米 (mm)' },
      { value: 'inch', label: '英寸 (in)' },
      { value: 'foot', label: '英尺 (ft)' },
      { value: 'yard', label: '码 (yd)' },
      { value: 'mile', label: '英里 (mi)' }
    ],
    toMeter: {
      meter: 1,
      kilometer: 1000,
      centimeter: 0.01,
      millimeter: 0.001,
      inch: 0.0254,
      foot: 0.3048,
      yard: 0.9144,
      mile: 1609.344
    },
    convert: (value, from, to) => {
      const converters = UNIT_CONVERSIONS['length']
      const meters = value * converters.toMeter[from]
      return meters / converters.toMeter[to]
    }
  },
  weight: {
    units: [
      { value: 'kilogram', label: '千克 (kg)' },
      { value: 'gram', label: '克 (g)' },
      { value: 'milligram', label: '毫克 (mg)' },
      { value: 'pound', label: '磅 (lb)' },
      { value: 'ounce', label: '盎司 (oz)' },
      { value: 'ton', label: '吨 (t)' }
    ],
    toKilogram: {
      kilogram: 1,
      gram: 0.001,
      milligram: 0.000001,
      pound: 0.45359237,
      ounce: 0.02834952,
      ton: 1000
    },
    convert: (value, from, to) => {
      const converters = UNIT_CONVERSIONS.weight
      const kg = value * converters.toKilogram[from]
      return kg / converters.toKilogram[to]
    }
  },
  percentage: {
    units: [
      { value: 'original', label: '原价' },
      { value: 'discount', label: '折扣价' },
      { value: 'tax', label: '税后价' }
    ],
    convert: (value, from, to, percentage = 20) => {
      if (from === to) return value
      if (from === 'original' && to === 'discount') {
        return value * (1 - percentage / 100)
      }
      if (from === 'discount' && to === 'original') {
        return value / (1 - percentage / 100)
      }
      if (from === 'original' && to === 'tax') {
        return value * (1 + percentage / 100)
      }
      if (from === 'tax' && to === 'original') {
        return value / (1 + percentage / 100)
      }
      return value
    }
  }
}

// === Helper Functions ===
function isNumber(value) {
  return !isNaN(parseFloat(value)) && isFinite(value)
}

function formatNumber(num, maxDecimals = 10) {
  if (!isNumber(num)) return 'Error'
  const parsed = parseFloat(num)
  if (Math.abs(parsed) >= 1e10 || (Math.abs(parsed) < 1e-6 && parsed !== 0)) {
    return parsed.toExponential(6)
  }
  return parseFloat(parsed.toFixed(maxDecimals)).toString()
}

function degreesToRadians(deg) {
  return deg * Math.PI / 180
}

function radiansToDegrees(rad) {
  return rad * 180 / Math.PI
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0) return NaN
  if (n === 0 || n === 1) return 1
  let result = 1
  for (let i = 2; i <= n; i++) {
    result *= i
  }
  return result
}

// === Mode Switching ===
function switchMode(mode) {
  currentMode = mode
  
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode)
  })

  document.querySelectorAll('.button').forEach(btnGroup => {
    btnGroup.classList.add('hidden')
  })

  const modeMap = {
    standard: 'standard-buttons',
    scientific: 'scientific-buttons',
    base: 'base-buttons',
    converter: 'converter-buttons'
  }

  const targetButtons = document.getElementById(modeMap[mode])
  if (targetButtons) {
    targetButtons.classList.remove('hidden')
  }

  if (mode === 'converter') {
    updateConverterDisplay()
  }
}

// === Standard Calculator Functions ===
function handleStandardClick(e) {
  if (!e.target.closest('button')) return

  const key = e.target
  const keyValue = key.textContent
  const displayValue = display.textContent
  const { type } = key.dataset
  const { previousKeyType } = standardMemory

  if (type === 'number') {
    if (displayValue === '0' || previousKeyType === 'operator' || previousKeyType === 'equal') {
      display.textContent = keyValue
    } else {
      display.textContent = displayValue + keyValue
    }
  }

  if (type === 'decimal') {
    if (!displayValue.includes('.')) {
      display.textContent = displayValue + '.'
    } else if (previousKeyType === 'operator' || previousKeyType === 'equal') {
      display.textContent = '0.'
    }
  }

  if (type === 'backspace') {
    const current = display.textContent
    if (current === '0' || current.length < 2) {
      display.textContent = '0'
    } else {
      display.textContent = current.substr(0, current.length - 1)
    }
  }

  if (type === 'percent') {
    display.textContent = formatNumber(parseFloat(displayValue) / 100)
  }

  if (type === 'zerozero') {
    if (display.textContent === '0' || previousKeyType === 'operator') {
      display.textContent = displayValue
    } else {
      display.textContent = displayValue + keyValue
    }
  }

  if (type === 'operator') {
    const firstNumber = standardMemory.firstNumber
    const operator = standardMemory.operator
    const secondNumber = displayValue

    if (firstNumber && operator && previousKeyType !== 'operator' && previousKeyType !== 'equal') {
      const calcValue = calculate(firstNumber, operator, secondNumber)
      display.textContent = formatNumber(calcValue)
      standardMemory.firstNumber = calcValue
    } else {
      standardMemory.firstNumber = displayValue
    }

    standardMemory.operator = key.dataset.key
  }

  if (type === 'equal') {
    let firstNumber = standardMemory.firstNumber
    const operator = standardMemory.operator
    let secondNumber = displayValue

    if (firstNumber) {
      if (previousKeyType === 'equal') {
        firstNumber = displayValue
        secondNumber = standardMemory.modValue
      }
      display.textContent = formatNumber(calculate(firstNumber, operator, secondNumber))
    }

    standardMemory.modValue = secondNumber
  }

  if (type !== 'clear') {
    const clearBtn = calculator.querySelector('[data-type="clear"]')
    clearBtn.textContent = 'CE'
  }

  if (type === 'clear') {
    if (key.textContent === 'AC') {
      standardMemory.firstNumber = null
      standardMemory.modValue = null
      standardMemory.operator = null
      standardMemory.previousKeyType = null
    } else {
      key.textContent = 'AC'
    }
    display.textContent = '0'
    key.textContent = 'AC'
  }

  standardMemory.previousKeyType = type
}

function calculate(firstNumber, operator, secondNumber) {
  firstNumber = parseFloat(firstNumber)
  secondNumber = parseFloat(secondNumber)

  if (operator === 'add') return firstNumber + secondNumber
  if (operator === 'substract') return firstNumber - secondNumber
  if (operator === 'multiply') return firstNumber * secondNumber
  if (operator === 'divide') return firstNumber / secondNumber
}

// === Scientific Calculator Functions ===
function handleScientificClick(e) {
  if (!e.target.closest('button')) return

  const key = e.target
  const keyValue = key.textContent
  const displayValue = display.textContent
  const { type } = key.dataset
  const { previousKeyType, waitingForSecondOperand } = scientificMemory

  if (type === 'number') {
    if (displayValue === '0' || previousKeyType === 'operator' || previousKeyType === 'equal' || waitingForSecondOperand) {
      display.textContent = keyValue
      scientificMemory.waitingForSecondOperand = false
    } else {
      display.textContent = displayValue + keyValue
    }
  }

  if (type === 'decimal') {
    if (!displayValue.includes('.')) {
      display.textContent = displayValue + '.'
    } else if (previousKeyType === 'operator' || previousKeyType === 'equal') {
      display.textContent = '0.'
    }
  }

  if (type === 'backspace') {
    const current = display.textContent
    if (current === '0' || current.length < 2) {
      display.textContent = '0'
    } else {
      display.textContent = current.substr(0, current.length - 1)
    }
  }

  if (type === 'operator') {
    const firstNumber = scientificMemory.firstNumber
    const operator = scientificMemory.operator
    const secondNumber = displayValue

    if (firstNumber && operator && previousKeyType !== 'operator' && previousKeyType !== 'equal') {
      const calcValue = calculate(firstNumber, operator, secondNumber)
      display.textContent = formatNumber(calcValue)
      scientificMemory.firstNumber = calcValue
    } else {
      scientificMemory.firstNumber = displayValue
    }

    scientificMemory.operator = key.dataset.key
  }

  if (type === 'equal') {
    let firstNumber = scientificMemory.firstNumber
    const operator = scientificMemory.operator
    let secondNumber = displayValue

    if (firstNumber) {
      if (previousKeyType === 'equal') {
        firstNumber = displayValue
        secondNumber = scientificMemory.modValue
      }
      display.textContent = formatNumber(calculate(firstNumber, operator, secondNumber))
    }

    scientificMemory.modValue = secondNumber
  }

  if (type === 'function') {
    const func = key.dataset.function
    const value = parseFloat(displayValue)

    switch (func) {
      case 'clearScientific':
        scientificMemory.firstNumber = null
        scientificMemory.modValue = null
        scientificMemory.operator = null
        scientificMemory.previousKeyType = null
        scientificMemory.waitingForSecondOperand = false
        display.textContent = '0'
        subDisplay.textContent = ''
        break

      case 'angleMode':
        angleMode = angleMode === 'deg' ? 'rad' : 'deg'
        key.textContent = angleMode === 'deg' ? 'DEG' : 'RAD'
        break

      case 'sin':
        display.textContent = formatNumber(angleMode === 'deg' ? Math.sin(degreesToRadians(value)) : Math.sin(value))
        break

      case 'cos':
        display.textContent = formatNumber(angleMode === 'deg' ? Math.cos(degreesToRadians(value)) : Math.cos(value))
        break

      case 'tan':
        display.textContent = formatNumber(angleMode === 'deg' ? Math.tan(degreesToRadians(value)) : Math.tan(value))
        break

      case 'square':
        display.textContent = formatNumber(value * value)
        break

      case 'cube':
        display.textContent = formatNumber(value * value * value)
        break

      case 'sqrt':
        display.textContent = formatNumber(Math.sqrt(value))
        break

      case 'reciprocal':
        display.textContent = formatNumber(1 / value)
        break

      case 'log':
        display.textContent = formatNumber(Math.log10(value))
        break

      case 'ln':
        display.textContent = formatNumber(Math.log(value))
        break

      case 'factorial':
        display.textContent = formatNumber(factorial(Math.floor(value)))
        break

      case 'powerOfTen':
        display.textContent = formatNumber(Math.pow(10, value))
        break

      case 'pow':
        scientificMemory.firstNumber = value
        scientificMemory.operator = 'pow'
        scientificMemory.waitingForSecondOperand = true
        subDisplay.textContent = value + ' ^ '
        break

      case 'mod':
        scientificMemory.firstNumber = value
        scientificMemory.operator = 'mod'
        scientificMemory.waitingForSecondOperand = true
        subDisplay.textContent = value + ' mod '
        break
    }
  }

  if (type === 'constant') {
    const constant = key.dataset.constant
    if (constant === 'pi') {
      display.textContent = formatNumber(PI)
    } else if (constant === 'e') {
      display.textContent = formatNumber(E)
    }
  }

  if (scientificMemory.waitingForSecondOperand && (type === 'number' || type === 'constant')) {
    const firstNum = parseFloat(scientificMemory.firstNumber)
    const secondNum = parseFloat(display.textContent)
    let result

    if (scientificMemory.operator === 'pow') {
      result = Math.pow(firstNum, secondNum)
    } else if (scientificMemory.operator === 'mod') {
      result = firstNum % secondNum
    }

    if (result !== undefined) {
      display.textContent = formatNumber(result)
      scientificMemory.waitingForSecondOperand = false
      subDisplay.textContent = ''
    }
  }

  scientificMemory.previousKeyType = type
}

// === Base Conversion Functions ===
function handleBaseClick(e) {
  if (!e.target.closest('button')) return

  const key = e.target
  const { type } = key.dataset

  if (key.classList.contains('base-btn')) {
    const newBase = key.dataset.base
    document.querySelectorAll('.base-btn').forEach(btn => btn.classList.remove('active'))
    key.classList.add('active')
    
    const decValue = baseMemory.value
    switch (newBase) {
      case 'dec':
        display.textContent = decValue.toString()
        break
      case 'bin':
        display.textContent = decValue.toString(2)
        break
      case 'hex':
        display.textContent = decValue.toString(16).toUpperCase()
        break
    }
    baseMemory.currentBase = newBase
    return
  }

  if (type === 'baseClear') {
    baseMemory.value = 0
    display.textContent = '0'
    return
  }

  if (type === 'baseBackspace') {
    const current = display.textContent
    if (current.length <= 1) {
      baseMemory.value = 0
      display.textContent = '0'
    } else {
      const newStr = current.slice(0, -1)
      const base = baseMemory.currentBase === 'dec' ? 10 : baseMemory.currentBase === 'bin' ? 2 : 16
      baseMemory.value = parseInt(newStr, base)
      display.textContent = newStr
    }
    return
  }

  if (type === 'base-number' || type === 'hex-number') {
    const digit = key.textContent
    const currentBase = baseMemory.currentBase

    if (currentBase === 'bin') {
      if (!['0', '1'].includes(digit)) return
    }

    if (currentBase === 'dec') {
      if (isNaN(parseInt(digit, 10))) return
    }

    const currentStr = display.textContent
    const base = currentBase === 'dec' ? 10 : currentBase === 'bin' ? 2 : 16
    
    if (currentStr === '0') {
      const newVal = parseInt(digit, base)
      baseMemory.value = newVal
      display.textContent = digit
    } else {
      const newStr = currentStr + digit
      const newVal = parseInt(newStr, base)
      if (!isNaN(newVal)) {
        baseMemory.value = newVal
        display.textContent = newStr
      }
    }
  }
}

// === Converter Functions ===
function updateConverterDisplay() {
  const { category, fromUnit, toUnit, inputValue, percentageValue } = converterMemory
  const value = parseFloat(inputValue) || 0

  let result
  if (category === 'percentage') {
    result = UNIT_CONVERSIONS.percentage.convert(value, fromUnit, toUnit, percentageValue)
  } else {
    result = UNIT_CONVERSIONS[category].convert(value, fromUnit, toUnit)
  }

  const resultInput = document.getElementById('converter-result')
  resultInput.value = formatNumber(result)
}

function populateUnitSelects(category) {
  const fromSelect = document.getElementById('converter-from')
  const toSelect = document.getElementById('converter-to')
  const units = UNIT_CONVERSIONS[category].units

  fromSelect.innerHTML = units.map(u => `<option value="${u.value}">${u.label}</option>`).join('')
  toSelect.innerHTML = units.map(u => `<option value="${u.value}">${u.label}</option>`).join('')

  if (units.length > 1) {
    fromSelect.value = units[0].value
    toSelect.value = units[1].value
    converterMemory.fromUnit = units[0].value
    converterMemory.toUnit = units[1].value
  }
}

function handleConverterClick(e) {
  if (!e.target.closest('button')) return

  const key = e.target
  const converterInput = document.getElementById('converter-input')

  if (key.classList.contains('category-btn')) {
    const category = key.dataset.category
    document.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'))
    key.classList.add('active')
    converterMemory.category = category
    populateUnitSelects(category)
    converterMemory.inputValue = '0'
    converterInput.value = '0'
    
    const percentageSettings = document.getElementById('percentage-settings')
    if (percentageSettings) {
      if (category === 'percentage') {
        percentageSettings.classList.remove('hidden')
      } else {
        percentageSettings.classList.add('hidden')
      }
    }
    
    updateConverterDisplay()
    return
  }

  if (key.classList.contains('converter-key')) {
    const action = key.dataset.key
    
    switch (action) {
      case 'clear':
        converterMemory.inputValue = '0'
        converterInput.value = '0'
        break
      case 'backspace':
        if (converterMemory.inputValue.length > 1) {
          converterMemory.inputValue = converterMemory.inputValue.slice(0, -1)
        } else {
          converterMemory.inputValue = '0'
        }
        converterInput.value = converterMemory.inputValue
        break
      case 'decimal':
        if (!converterMemory.inputValue.includes('.')) {
          converterMemory.inputValue += '.'
          converterInput.value = converterMemory.inputValue
        }
        break
      case 'negate':
        const val = parseFloat(converterMemory.inputValue)
        converterMemory.inputValue = (val * -1).toString()
        converterInput.value = converterMemory.inputValue
        break
      case 'swap':
        const temp = converterMemory.fromUnit
        converterMemory.fromUnit = converterMemory.toUnit
        converterMemory.toUnit = temp
        
        const fromSelect = document.getElementById('converter-from')
        const toSelect = document.getElementById('converter-to')
        const tempVal = fromSelect.value
        fromSelect.value = toSelect.value
        toSelect.value = tempVal
        
        converterMemory.inputValue = document.getElementById('converter-result').value
        converterInput.value = converterMemory.inputValue
        break
      default:
        if (converterMemory.inputValue === '0') {
          converterMemory.inputValue = action
        } else {
          converterMemory.inputValue += action
        }
        converterInput.value = converterMemory.inputValue
    }
    
    updateConverterDisplay()
  }
}

function handleUnitChange(e) {
  if (e.target.id === 'converter-from') {
    converterMemory.fromUnit = e.target.value
  } else if (e.target.id === 'converter-to') {
    converterMemory.toUnit = e.target.value
  }
  updateConverterDisplay()
}

function handleConverterInputChange(e) {
  const value = e.target.value
  const sanitized = value.replace(/[^0-9.\-]/g, '')
  if (sanitized !== value) {
    e.target.value = sanitized
  }
  converterMemory.inputValue = sanitized || '0'
  updateConverterDisplay()
}

function handlePercentageInputChange(e) {
  const value = e.target.value
  const sanitized = value.replace(/[^0-9.]/g, '')
  if (sanitized !== value) {
    e.target.value = sanitized
  }
  const percentage = parseFloat(sanitized) || 0
  converterMemory.percentageValue = percentage
  updateConverterDisplay()
}

// === Keyboard Support ===
function handleKeyDown(e) {
  const key = e.key
  
  if (currentMode === 'standard' || currentMode === 'scientific') {
    const displayValue = display.textContent
    
    if (/^[0-9]$/.test(key)) {
      if (displayValue === '0') {
        display.textContent = key
      } else {
        display.textContent = displayValue + key
      }
      if (currentMode === 'standard') {
        standardMemory.previousKeyType = 'number'
      } else {
        scientificMemory.previousKeyType = 'number'
      }
      return
    }

    if (key === '.') {
      if (!displayValue.includes('.')) {
        display.textContent = displayValue + '.'
      }
      return
    }

    if (key === '+' || key === '-' || key === '*' || key === '/') {
      const opMap = { '+': 'add', '-': 'substract', '*': 'multiply', '/': 'divide' }
      if (currentMode === 'standard') {
        if (standardMemory.firstNumber && standardMemory.operator && standardMemory.previousKeyType !== 'operator' && standardMemory.previousKeyType !== 'equal') {
          const calcValue = calculate(standardMemory.firstNumber, standardMemory.operator, displayValue)
          display.textContent = formatNumber(calcValue)
          standardMemory.firstNumber = calcValue
        } else {
          standardMemory.firstNumber = displayValue
        }
        standardMemory.operator = opMap[key]
        standardMemory.previousKeyType = 'operator'
      } else {
        if (scientificMemory.firstNumber && scientificMemory.operator && scientificMemory.previousKeyType !== 'operator' && scientificMemory.previousKeyType !== 'equal') {
          const calcValue = calculate(scientificMemory.firstNumber, scientificMemory.operator, displayValue)
          display.textContent = formatNumber(calcValue)
          scientificMemory.firstNumber = calcValue
        } else {
          scientificMemory.firstNumber = displayValue
        }
        scientificMemory.operator = opMap[key]
        scientificMemory.previousKeyType = 'operator'
      }
      return
    }

    if (key === 'Enter' || key === '=') {
      e.preventDefault()
      if (currentMode === 'standard') {
        let firstNumber = standardMemory.firstNumber
        const operator = standardMemory.operator
        let secondNumber = displayValue

        if (firstNumber) {
          if (standardMemory.previousKeyType === 'equal') {
            firstNumber = displayValue
            secondNumber = standardMemory.modValue
          }
          display.textContent = formatNumber(calculate(firstNumber, operator, secondNumber))
        }
        standardMemory.modValue = secondNumber
        standardMemory.previousKeyType = 'equal'
      }
      return
    }

    if (key === 'Escape') {
      if (currentMode === 'standard') {
        standardMemory.firstNumber = null
        standardMemory.modValue = null
        standardMemory.operator = null
        standardMemory.previousKeyType = null
      } else {
        scientificMemory.firstNumber = null
        scientificMemory.modValue = null
        scientificMemory.operator = null
        scientificMemory.previousKeyType = null
        scientificMemory.waitingForSecondOperand = false
        subDisplay.textContent = ''
      }
      display.textContent = '0'
      return
    }

    if (key === 'Backspace') {
      e.preventDefault()
      startBackspaceRepeat()
    }

    if (key === 'Delete') {
      if (currentMode === 'standard') {
        standardMemory.firstNumber = null
        standardMemory.modValue = null
        standardMemory.operator = null
        standardMemory.previousKeyType = null
      }
      display.textContent = '0'
      return
    }
  }

  if (currentMode === 'converter') {
    const converterInput = document.getElementById('converter-input')
    if (/^[0-9]$/.test(key)) {
      e.preventDefault()
      if (converterMemory.inputValue === '0') {
        converterMemory.inputValue = key
      } else {
        converterMemory.inputValue += key
      }
      converterInput.value = converterMemory.inputValue
      updateConverterDisplay()
      return
    }
    if (key === '.') {
      e.preventDefault()
      if (!converterMemory.inputValue.includes('.')) {
        converterMemory.inputValue += '.'
        converterInput.value = converterMemory.inputValue
        updateConverterDisplay()
      }
      return
    }
    if (key === 'Backspace') {
      e.preventDefault()
      if (converterMemory.inputValue.length > 1) {
        converterMemory.inputValue = converterMemory.inputValue.slice(0, -1)
      } else {
        converterMemory.inputValue = '0'
      }
      converterInput.value = converterMemory.inputValue
      updateConverterDisplay()
      return
    }
    if (key === 'Escape') {
      converterMemory.inputValue = '0'
      converterInput.value = '0'
      updateConverterDisplay()
      return
    }
  }

  if (currentMode === 'base') {
    const currentBase = baseMemory.currentBase
    const currentStr = display.textContent

    if (/^[0-9]$/.test(key)) {
      if (currentBase === 'bin' && !['0', '1'].includes(key)) {
        return
      }
      e.preventDefault()
      if (currentStr === '0') {
        const base = currentBase === 'dec' ? 10 : currentBase === 'bin' ? 2 : 16
        const newVal = parseInt(key, base)
        baseMemory.value = newVal
        display.textContent = key
      } else {
        const base = currentBase === 'dec' ? 10 : currentBase === 'bin' ? 2 : 16
        const newStr = currentStr + key
        const newVal = parseInt(newStr, base)
        if (!isNaN(newVal)) {
          baseMemory.value = newVal
          display.textContent = newStr
        }
      }
      return
    }

    if (/^[a-fA-F]$/.test(key)) {
      if (currentBase !== 'hex') {
        return
      }
      e.preventDefault()
      const upperKey = key.toUpperCase()
      if (currentStr === '0') {
        baseMemory.value = parseInt(upperKey, 16)
        display.textContent = upperKey
      } else {
        const newStr = currentStr + upperKey
        const newVal = parseInt(newStr, 16)
        if (!isNaN(newVal)) {
          baseMemory.value = newVal
          display.textContent = newStr
        }
      }
      return
    }

    if (key === 'Backspace') {
      e.preventDefault()
      if (currentStr.length <= 1) {
        baseMemory.value = 0
        display.textContent = '0'
      } else {
        const newStr = currentStr.slice(0, -1)
        const base = currentBase === 'dec' ? 10 : currentBase === 'bin' ? 2 : 16
        baseMemory.value = parseInt(newStr, base)
        display.textContent = newStr
      }
      return
    }

    if (key === 'Escape' || key === 'Delete') {
      e.preventDefault()
      baseMemory.value = 0
      display.textContent = '0'
      return
    }
  }
}

function handleKeyUp(e) {
  if (e.key === 'Backspace') {
    stopBackspaceRepeat()
  }
}

// === Backspace Repeat ===
function startBackspaceRepeat() {
  performBackspace()
  
  backspaceTimer = setTimeout(() => {
    backspaceInterval = setInterval(performBackspace, BACKSPACE_INTERVAL)
  }, BACKSPACE_DELAY)
}

function stopBackspaceRepeat() {
  if (backspaceTimer) {
    clearTimeout(backspaceTimer)
    backspaceTimer = null
  }
  if (backspaceInterval) {
    clearInterval(backspaceInterval)
    backspaceInterval = null
  }
}

function performBackspace() {
  if (currentMode === 'standard' || currentMode === 'scientific') {
    const current = display.textContent
    if (current === '0' || current.length < 2) {
      display.textContent = '0'
    } else {
      display.textContent = current.substr(0, current.length - 1)
    }
  }
}

// === Input Validation ===
function isValidInput(value, mode) {
  if (mode === 'standard' || mode === 'scientific') {
    return /^[0-9.\-eEπ]*$/.test(value)
  }
  if (mode === 'base') {
    const currentBase = baseMemory.currentBase
    if (currentBase === 'bin') {
      return /^[01]*$/.test(value)
    }
    if (currentBase === 'dec') {
      return /^[0-9]*$/.test(value)
    }
    if (currentBase === 'hex') {
      return /^[0-9A-Fa-f]*$/.test(value)
    }
  }
  return true
}

// === Event Listeners ===
function initEventListeners() {
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode))
  })

  const standardButtons = document.getElementById('standard-buttons')
  if (standardButtons) {
    standardButtons.addEventListener('click', handleStandardClick)
    
    const backspaceBtn = standardButtons.querySelector('[data-type="backspace"]')
    if (backspaceBtn) {
      backspaceBtn.addEventListener('mousedown', startBackspaceRepeat)
      backspaceBtn.addEventListener('mouseup', stopBackspaceRepeat)
      backspaceBtn.addEventListener('mouseleave', stopBackspaceRepeat)
      backspaceBtn.addEventListener('touchstart', startBackspaceRepeat)
      backspaceBtn.addEventListener('touchend', stopBackspaceRepeat)
    }
  }

  const scientificButtons = document.getElementById('scientific-buttons')
  if (scientificButtons) {
    scientificButtons.addEventListener('click', handleScientificClick)
    
    const backspaceBtn = scientificButtons.querySelector('[data-type="backspace"]')
    if (backspaceBtn) {
      backspaceBtn.addEventListener('mousedown', startBackspaceRepeat)
      backspaceBtn.addEventListener('mouseup', stopBackspaceRepeat)
      backspaceBtn.addEventListener('mouseleave', stopBackspaceRepeat)
      backspaceBtn.addEventListener('touchstart', startBackspaceRepeat)
      backspaceBtn.addEventListener('touchend', stopBackspaceRepeat)
    }
  }

  const baseButtons = document.getElementById('base-buttons')
  if (baseButtons) {
    baseButtons.addEventListener('click', handleBaseClick)
  }

  const converterButtons = document.getElementById('converter-buttons')
  if (converterButtons) {
    converterButtons.addEventListener('click', handleConverterClick)
  }

  const fromSelect = document.getElementById('converter-from')
  const toSelect = document.getElementById('converter-to')
  const converterInput = document.getElementById('converter-input')
  const percentageInput = document.getElementById('percentage-value')

  if (fromSelect) fromSelect.addEventListener('change', handleUnitChange)
  if (toSelect) toSelect.addEventListener('change', handleUnitChange)
  if (converterInput) converterInput.addEventListener('input', handleConverterInputChange)
  if (percentageInput) percentageInput.addEventListener('input', handlePercentageInputChange)

  document.addEventListener('keydown', handleKeyDown)
  document.addEventListener('keyup', handleKeyUp)
}

// === Initialization ===
function init() {
  populateUnitSelects('temperature')
  initEventListeners()
  display.textContent = '0'
}

// Run initialization
document.addEventListener('DOMContentLoaded', init)
