import BankSimulator from '../components/BankSimulator.jsx'

export default function SimulatorPage({ dark }) {
  return (
    <div className="h-full overflow-hidden bg-bank-bg text-bank-text">
      <BankSimulator dark={dark} />
    </div>
  )
}
