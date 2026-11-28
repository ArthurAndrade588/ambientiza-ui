import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { mensagemErro } from '../utils';
import { IconBrand } from '../components/Icons';

export default function Login() {
  const { entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await entrar({ email, senha });
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="page auth">
      <header style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ marginBottom: 12 }}>
          <IconBrand width="56" height="56" />
        </div>
        <h1 className="title">Ambientiza</h1>
        <p className="subtitle">Pequenas atitudes, grande impacto sustentável.</p>
      </header>

      <form className="card form" onSubmit={enviar}>
        <label className="field">
          <span>E-mail</span>
          <input
            className="input"
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label className="field">
          <span>Senha</span>
          <input
            className="input"
            type="password"
            placeholder="Sua senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        {erro && <p className="error" role="alert">{erro}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar na plataforma'}
        </button>
      </form>

      <p className="hint centro">
        Ainda não tem conta? <Link to="/cadastro">Cadastre-se grátis</Link>
      </p>
    </main>
  );
}
