import SignalsTerminal from "@/components/SignalsTerminal";
import { getMACrossoverSignals } from "@/app/actions";

export default function ExchangeFuturesPage() {
  return (
    <SignalsTerminal
      title="EXCHANGE FUTURES"
      description="Market Data"
      fetchAction={getMACrossoverSignals}
      initialData={[]}
      alertKey="market_overview"
    />
  );
}
