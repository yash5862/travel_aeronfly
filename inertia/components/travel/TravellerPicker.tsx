import { useEffect, useRef, useState } from 'react'

type Cabin = 'economy' | 'premium_economy' | 'business' | 'first'

const CABIN_LABEL: Record<Cabin, string> = {
  economy: 'Economy',
  premium_economy: 'Premium economy',
  business: 'Business',
  first: 'First',
}

type Props = {
  adultsName?: string
  childrenName?: string
  infantsName?: string
  cabinName?: string
  showInfants?: boolean
  showCabin?: boolean
}

export default function TravellerPicker({
  adultsName = 'adults',
  childrenName = 'children',
  infantsName = 'infants',
  cabinName = 'cabinClass',
  showInfants = true,
  showCabin = true,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [adults, setAdults] = useState(1)
  const [children, setChildren] = useState(0)
  const [infants, setInfants] = useState(0)
  const [cabin, setCabin] = useState<Cabin>('economy')

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  const travellers = adults + children + infants
  const summary = `${travellers} Traveller${travellers === 1 ? '' : 's'}${
    showCabin ? `, ${CABIN_LABEL[cabin]}` : ''
  }`

  function step(current: number, delta: number, min: number, max: number) {
    return Math.min(max, Math.max(min, current + delta))
  }

  return (
    <div className="booking-travellers" ref={rootRef}>
      <span className="booking-suggest__label">Travellers{showCabin ? ' & cabin' : ''}</span>
      <input type="hidden" name={adultsName} value={adults} />
      <input type="hidden" name={childrenName} value={children} />
      {showInfants ? <input type="hidden" name={infantsName} value={infants} /> : null}
      {showCabin ? <input type="hidden" name={cabinName} value={cabin} /> : null}
      <button
        type="button"
        className="booking-travellers__button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {summary}
      </button>
      {open ? (
        <div className="booking-travellers__panel">
          <Stepper
            label="Adults"
            hint="12+ years"
            value={adults}
            onStep={(delta) => setAdults((value) => step(value, delta, 1, 9))}
          />
          <Stepper
            label="Children"
            hint="2–11 years"
            value={children}
            onStep={(delta) => setChildren((value) => step(value, delta, 0, 9))}
          />
          {showInfants ? (
            <Stepper
              label="Infants"
              hint="Under 2 years"
              value={infants}
              onStep={(delta) => setInfants((value) => step(value, delta, 0, 9))}
            />
          ) : null}
          {showCabin ? (
            <label className="booking-travellers__cabin">
              Cabin
              <select
                className="booking-suggest__input"
                value={cabin}
                onChange={(event) => setCabin(event.target.value as Cabin)}
              >
                <option value="economy">Economy</option>
                <option value="premium_economy">Premium economy</option>
                <option value="business">Business</option>
                <option value="first">First</option>
              </select>
            </label>
          ) : null}
          <button type="button" className="dash-btn dash-btn--primary" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      ) : null}
    </div>
  )
}

function Stepper({
  label,
  hint,
  value,
  onStep,
}: {
  label: string
  hint: string
  value: number
  onStep: (delta: number) => void
}) {
  return (
    <div className="booking-travellers__row">
      <div>
        <strong>{label}</strong>
        <small>{hint}</small>
      </div>
      <div className="booking-travellers__stepper">
        <button type="button" onClick={() => onStep(-1)} aria-label={`Decrease ${label}`}>
          −
        </button>
        <span>{value}</span>
        <button type="button" onClick={() => onStep(1)} aria-label={`Increase ${label}`}>
          +
        </button>
      </div>
    </div>
  )
}
