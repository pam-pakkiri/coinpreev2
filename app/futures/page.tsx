import SignalsTerminal from '@/components/SignalsTerminal';
import { getBinanceFuturesSignalsAction } from '@/app/actions';

export default function BinanceFuturesPage() {
    return (
        <SignalsTerminal
            title="EXCHANGE FUTURES MARKET"
            description="Futures Data"
            fetchAction={getBinanceFuturesSignalsAction}
            initialData={[]}
            alertKey="futures"
        />
    );
}
