import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, Cloud, Loader2, ShieldCheck } from 'lucide-react';
import { LOGO_URL } from '../constants';
import { auth, googleProvider } from '../firebase';

interface LoginScreenProps {
  authReady: boolean;
}

function formatAuthError(error: unknown): { message: string; code: string } {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        message: 'A janela de login do Google foi fechada antes da conclusão.',
        code,
      };
    case 'auth/cancelled-popup-request':
      return {
        message: 'Já existe uma janela de login aberta. Conclua ou tente novamente em instantes.',
        code,
      };
    case 'auth/popup-blocked':
      return {
        message:
          'O navegador bloqueou a janela do Google. Permita pop-ups para este endereço e tente novamente.',
        code,
      };
    case 'auth/unauthorized-domain':
      return {
        message: `O domínio "${host || 'atual'}" não está autorizado no Firebase Authentication. Adicione-o em Domínios Autorizados no console do Firebase.`,
        code,
      };
    case 'auth/operation-not-allowed':
      return {
        message:
          'O login com Google está desativado no projeto Firebase. Ative o provedor Google em Authentication → Sign-in method.',
        code,
      };
    case 'auth/network-request-failed':
      return {
        message:
          'Falha de conexão com o Google. Verifique sua internet ou bloqueadores de anúncio/firewall e tente novamente.',
        code,
      };
    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return {
        message:
          'Este navegador bloqueou o armazenamento local/cookies necessários para o login. Desative o modo restrito ou abra fora da aba anônima.',
        code,
      };
    case 'auth/user-disabled':
      return {
        message: 'Esta conta Google está desativada para acessar o sistema.',
        code,
      };
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return {
        message: 'Configuração de autenticação inválida no Firebase para este aplicativo.',
        code,
      };
    case 'auth/internal-error':
      return {
        message:
          'Erro interno do serviço de autenticação do Google/Firebase. Verifique se cookies de terceiros estão liberados e tente novamente.',
        code,
      };
    default:
      return {
        message:
          rawMessage && !code
            ? `Não foi possível entrar com sua conta Google: ${rawMessage}`
            : 'Não foi possível entrar com sua conta Google. Tente novamente.',
        code,
      };
  }
}

export function LoginScreen({ authReady }: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<{ message: string; code: string } | null>(null);

  const handleGoogleSignIn = async () => {
    if (!authReady || signingIn) return;
    setLoginError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Próximo da Vez Google Sign-In Error:', error);
      setLoginError(formatAuthError(error));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-4 sm:p-6 select-none">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/80 grid grid-cols-1 md:grid-cols-12">
        {/* Painel Visual com o Logotipo Oficial Próximo da Vez */}
        <div className="md:col-span-6 relative min-h-[230px] md:min-h-[500px] bg-slate-900 overflow-hidden flex flex-col justify-end">
          <img
            src={LOGO_URL}
            alt="Próximo da Vez - Controle Inteligente de Fluxo de Atendimento"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/10" />

          <div className="relative z-10 p-6 sm:p-7 text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 backdrop-blur-md text-emerald-200 text-xs font-bold mb-2.5">
              <Cloud className="w-3.5 h-3.5" />
              <span>Sincronização em Tempo Real na Nuvem</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight leading-none">
              <span className="text-white">Próximo </span>
              <span className="text-emerald-400">da Vez</span>
            </h1>
            <p className="text-slate-200 text-sm mt-1.5 font-medium">
              Controle Inteligente de Fluxo de Atendimento
            </p>
          </div>
        </div>

        {/* Painel do Acesso Google em Nuvem */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-gradient-to-br from-blue-600 to-emerald-500 shrink-0">
                <img
                  src={LOGO_URL}
                  alt="Emblema Próximo da Vez"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 leading-tight">
                  Acesso na Nuvem
                </h2>
                <p className="text-xs text-slate-500">
                  Entre com sua conta Google para sincronizar todos os dispositivos da loja
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Fila, Atendimentos e Relatórios na Nuvem</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Ao entrar com a mesma conta Google em outros tablets ou computadores, toda a
                movimentação da fila e os relatórios atualizam ao vivo.
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm font-medium flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <div className="space-y-1 min-w-0">
                  <p className="leading-snug">{loginError.message}</p>
                  {loginError.code && (
                    <p className="text-xs font-mono text-red-600 break-all">
                      Código: {loginError.code}
                    </p>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={!authReady || signingIn}
              className="w-full py-4 px-5 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 disabled:opacity-60 active:scale-[0.99] text-white font-bold text-base sm:text-lg rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              {!authReady || signingIn ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{!authReady ? 'Conectando à nuvem...' : 'Autenticando...'}</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#FFFFFF"
                      d="M21.35 11.1h-9.17v2.98h5.27c-.23 1.47-1.68 4.31-5.27 4.31-3.17 0-5.76-2.63-5.76-5.89s2.59-5.89 5.76-5.89c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.08 14.68 3.2 12.18 3.2 7.22 3.2 3.2 7.22 3.2 12.2s4.02 9 8.98 9c5.18 0 8.62-3.64 8.62-8.77 0-.59-.06-1.04-.15-1.33z"
                    />
                  </svg>
                  <span>Entrar com Google</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
