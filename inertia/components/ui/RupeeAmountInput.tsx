import { useEffect, useState, type ClipboardEvent } from 'react'
import { paiseToRupeesInput, rupeesInputToPaise } from '~/lib/rupees'

type RupeeAmountInputProps = {
  valueInPaise: number
  onChangePaise: (paise: number) => void
  disabled?: boolean
  placeholder?: string
  prefixClassName?: string
  inputClassName?: string
  wrapClassName?: string
  name?: string
  id?: string
}

export function RupeeAmountInput({
  valueInPaise,
  onChangePaise,
  disabled,
  placeholder = '0.00',
  prefixClassName = 'wallet-modal__input-prefix',
  inputClassName = 'wallet-modal__input',
  wrapClassName = 'wallet-modal__amount-wrap',
  name,
  id,
}: RupeeAmountInputProps) {
  const [text, setText] = useState(paiseToRupeesInput(valueInPaise))

  useEffect(() => {
    setText(paiseToRupeesInput(valueInPaise))
  }, [valueInPaise])

  const apply = (next: string) => {
    if (!/^\d*(\.\d{0,2})?$/.test(next)) return
    setText(next)
    onChangePaise(rupeesInputToPaise(next))
  }

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return
    event.preventDefault()
    apply(event.clipboardData.getData('text').trim().replace(/[₹,\s]/g, ''))
  }

  return (
    <div className={wrapClassName}>
      <span className={prefixClassName} aria-hidden>
        ₹
      </span>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={inputClassName}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => apply(event.target.value)}
        onPaste={onPaste}
      />
    </div>
  )
}
