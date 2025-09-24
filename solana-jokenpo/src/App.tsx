// App.tsx
import React, { useEffect, useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { 
    connection, 
    sendInstruction, 
    readPda 
} from "./solana";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import "./App.css"; // Se quiser estilos

interface HistoryRecord {
    player: number;
    program: number;
    result: number;
}

export default function App() {
    const wallet = useWallet();
    const [solBalance, setSolBalance] = useState<number>(0);
    const [credits, setCredits] = useState<number>(0);
    const [score, setScore] = useState<number>(0);
    const [history, setHistory] = useState<HistoryRecord[]>([]);

    // Atualiza saldo SOL
    const fetchSolBalance = async () => {
        if (wallet.publicKey) {
            const balance = await connection.getBalance(wallet.publicKey);
            setSolBalance(balance / LAMPORTS_PER_SOL);
        }
    };

    // Atualiza dados do PDA
    const fetchGameData = async () => {
        if (wallet.publicKey) {
            try {
                const data = await readPda(wallet.publicKey);
                setCredits(data.credits);
                setScore(data.score);
                setHistory(data.history);
            } catch (err) {
                console.error("Erro lendo PDA:", err);
            }
        }
    };

    useEffect(() => {
        if (wallet.connected) {
            fetchSolBalance();
            fetchGameData();
        }
    }, [wallet.connected]);

    const handleBuyCredit = async () => {
        try {
            await sendInstruction(wallet, 0xff); // comprar créditos
            await fetchSolBalance();
            await fetchGameData();
            alert("Créditos comprados!");
        } catch (err) {
            console.error(err);
            alert("Erro ao comprar créditos");
        }
    };

    const handlePlay = async (choice: number) => {
        try {
            await sendInstruction(wallet, choice);
            await fetchGameData();
        } catch (err: any) {
            console.error(err);
            if (err.message.includes("Wallet not connected")) alert("Conecte a carteira primeiro!");
            else if (err.message.includes("Custom(1)")) alert("Sem créditos!");
            else alert("Erro ao jogar");
        }
    };

    const renderResult = (result: number) => {
        if (result === 0) return "Loss";
        if (result === 1) return "Draw";
        if (result === 2) return "Win";
        return "?";
    };

    return (
        <div className="App">
            <h1>Jokenpo Solana</h1>
            <WalletMultiButton />

            {wallet.connected && (
                <>
                    <p><strong>SALDO SOL:</strong> {solBalance.toFixed(4)} SOL</p>
                    <p><strong>CRÉDITOS:</strong> {credits}</p>
                    <p><strong>SCORE:</strong> {score}</p>

                    <div>
                        <button onClick={handleBuyCredit}>Comprar Créditos (0.01 SOL)</button>
                    </div>

                    <div>
                        <h3>Escolha sua jogada:</h3>
                        <button onClick={() => handlePlay(0)}>Pedra</button>
                        <button onClick={() => handlePlay(1)}>Papel</button>
                        <button onClick={() => handlePlay(2)}>Tesoura</button>
                    </div>

                    <div>
                        <h3>Histórico:</h3>
                        <table border={1}>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Player</th>
                                    <th>Program</th>
                                    <th>Resultado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((h, i) => (
                                    <tr key={i}>
                                        <td>{i + 1}</td>
                                        <td>{h.player === 0 ? "Pedra" : h.player === 1 ? "Papel" : "Tesoura"}</td>
                                        <td>{h.program === 0 ? "Pedra" : h.program === 1 ? "Papel" : "Tesoura"}</td>
                                        <td>{renderResult(h.result)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}
