import React, { useMemo, useState } from 'react';
import {
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Crown,
  ExternalLink,
  MailCheck,
  Pencil,
  Plus,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { BOOTSTRAP_MASTER_EMAIL } from '../constants';
import { CompanyRecord, PlatformMaster, UserAccessEntry, UserAccessRole } from '../types';
import { BLUEPRINT_LIMITS, isValidEmail, normalizeEmail } from '../utils/validation';

interface CompaniesAccessPanelProps {
  activeStoreId: string;
  personalStoreId: string;
  companies: CompanyRecord[];
  userAccessList: UserAccessEntry[];
  platformMasters: PlatformMaster[];
  loading: boolean;
  onCreateCompany: (payload: {
    name: string;
    adminEmail: string;
    adminName: string;
  }) => Promise<void>;
  onUpdateCompany: (
    companyId: string,
    payload: { name: string; adminEmail: string; adminName: string }
  ) => Promise<void>;
  onToggleCompanyStatus: (companyId: string, nextStatus: 'active' | 'suspended') => Promise<void>;
  onDeleteCompany: (companyId: string) => Promise<void>;
  onSwitchActiveStore: (storeId: string) => Promise<void>;
  onSaveUserAccess: (payload: {
    email: string;
    displayName: string;
    companyId: string;
    companyName: string;
    role: UserAccessRole;
    status: 'active' | 'suspended';
  }) => Promise<void>;
  onToggleUserAccessStatus: (email: string, nextStatus: 'active' | 'suspended') => Promise<void>;
  onDeleteUserAccess: (email: string) => Promise<void>;
  onSavePlatformMaster: (payload: { email: string; displayName: string }) => Promise<void>;
  onDeletePlatformMaster: (email: string) => Promise<void>;
}

export function CompaniesAccessPanel({
  activeStoreId,
  personalStoreId,
  companies,
  userAccessList,
  platformMasters,
  loading,
  onCreateCompany,
  onUpdateCompany,
  onToggleCompanyStatus,
  onDeleteCompany,
  onSwitchActiveStore,
  onSaveUserAccess,
  onToggleUserAccessStatus,
  onDeleteUserAccess,
  onSavePlatformMaster,
  onDeletePlatformMaster,
}: CompaniesAccessPanelProps) {
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Card 1: Companies state
  const [companyName, setCompanyName] = useState('');
  const [companyAdminEmail, setCompanyAdminEmail] = useState('');
  const [companyAdminName, setCompanyAdminName] = useState('');
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [editCompanyName, setEditCompanyName] = useState('');
  const [editCompanyAdminEmail, setEditCompanyAdminEmail] = useState('');
  const [editCompanyAdminName, setEditCompanyAdminName] = useState('');
  const [confirmDeleteCompanyId, setConfirmDeleteCompanyId] = useState<string | null>(null);

  // Card 2: Gmail Users state
  const [companyFilter, setCompanyFilter] = useState<string>('ALL');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserCompanyId, setNewUserCompanyId] = useState<string>('individual');
  const [newUserRole, setNewUserRole] = useState<UserAccessRole>('secondary');
  const [editingAccessEmail, setEditingAccessEmail] = useState<string | null>(null);
  const [editAccessName, setEditAccessName] = useState('');
  const [editAccessCompanyId, setEditAccessCompanyId] = useState<string>('individual');
  const [editAccessRole, setEditAccessRole] = useState<UserAccessRole>('secondary');
  const [confirmDeleteAccessEmail, setConfirmDeleteAccessEmail] = useState<string | null>(null);

  // Card 3: Platform Masters state
  const [newMasterEmail, setNewMasterEmail] = useState('');
  const [newMasterName, setNewMasterName] = useState('');
  const [editingMasterEmail, setEditingMasterEmail] = useState<string | null>(null);
  const [editMasterName, setEditMasterName] = useState('');
  const [confirmDeleteMasterEmail, setConfirmDeleteMasterEmail] = useState<string | null>(null);

  const showMessage = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const getCompanyLabel = (companyId: string, fallback = 'Individual') => {
    if (!companyId || companyId === 'individual') return 'Individual';
    return companies.find((c) => c.id === companyId)?.name || fallback;
  };

  const filteredUsers = useMemo(() => {
    if (companyFilter === 'ALL') return userAccessList;
    return userAccessList.filter((item) => item.companyId === companyFilter);
  }, [companyFilter, userAccessList]);

  const totalMastersCount = 1 + platformMasters.length;

  const runAction = async (key: string, fn: () => Promise<void>, successMessage: string) => {
    if (busyKey) return;
    setBusyKey(key);
    try {
      await fn();
      showMessage('success', successMessage);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erro ao salvar na nuvem.';
      showMessage('error', msg);
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = companyName.trim();
    const normalizedEmail = normalizeEmail(companyAdminEmail);
    const trimmedAdminName = companyAdminName.trim();

    if (!trimmedName) {
      showMessage('error', 'Informe o nome da empresa.');
      return;
    }
    if (normalizedEmail && !isValidEmail(normalizedEmail)) {
      showMessage('error', 'Informe um Gmail válido para o Administrador Principal.');
      return;
    }

    await runAction(
      'create_company',
      async () => {
        await onCreateCompany({
          name: trimmedName,
          adminEmail: normalizedEmail,
          adminName: trimmedAdminName,
        });
        setCompanyName('');
        setCompanyAdminEmail('');
        setCompanyAdminName('');
      },
      `Empresa "${trimmedName}" criada com sucesso!`
    );
  };

  const handleSaveCompanyEdit = async (companyId: string) => {
    const trimmedName = editCompanyName.trim();
    const normalizedEmail = normalizeEmail(editCompanyAdminEmail);
    if (!trimmedName) {
      showMessage('error', 'O nome da empresa não pode ficar vazio.');
      return;
    }
    if (normalizedEmail && !isValidEmail(normalizedEmail)) {
      showMessage('error', 'Informe um Gmail válido para o Administrador Principal.');
      return;
    }

    await runAction(
      `edit_company_${companyId}`,
      async () => {
        await onUpdateCompany(companyId, {
          name: trimmedName,
          adminEmail: normalizedEmail,
          adminName: editCompanyAdminName.trim(),
        });
        setEditingCompanyId(null);
      },
      `Empresa "${trimmedName}" atualizada.`
    );
  };

  const handleAddUserAccessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = normalizeEmail(newUserEmail);
    const trimmedName = newUserName.trim();

    if (!isValidEmail(normalizedEmail)) {
      showMessage('error', 'Informe um e-mail Gmail válido.');
      return;
    }
    if (normalizedEmail === BOOTSTRAP_MASTER_EMAIL) {
      showMessage('error', 'Este e-mail já é o Proprietário Master (Bootstrap) permanente.');
      return;
    }

    const companyNameResolved = getCompanyLabel(newUserCompanyId);
    await runAction(
      'add_user_access',
      async () => {
        await onSaveUserAccess({
          email: normalizedEmail,
          displayName: trimmedName || normalizedEmail.split('@')[0],
          companyId: newUserCompanyId,
          companyName: companyNameResolved,
          role: newUserRole,
          status: 'active',
        });
        setNewUserEmail('');
        setNewUserName('');
        setNewUserCompanyId('individual');
        setNewUserRole('secondary');
      },
      `Acesso liberado para ${normalizedEmail}.`
    );
  };

  const handleSaveAccessEdit = async (entry: UserAccessEntry) => {
    const trimmedName = editAccessName.trim() || entry.email.split('@')[0];
    const companyNameResolved = getCompanyLabel(editAccessCompanyId);

    await runAction(
      `edit_access_${entry.email}`,
      async () => {
        await onSaveUserAccess({
          email: entry.email,
          displayName: trimmedName,
          companyId: editAccessCompanyId,
          companyName: companyNameResolved,
          role: editAccessRole,
          status: entry.status,
        });
        setEditingAccessEmail(null);
      },
      `Acesso de ${entry.email} atualizado.`
    );
  };

  const handleAddMasterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = normalizeEmail(newMasterEmail);
    const trimmedName = newMasterName.trim();

    if (!isValidEmail(normalizedEmail)) {
      showMessage('error', 'Informe um e-mail Google válido para o novo Master.');
      return;
    }
    if (normalizedEmail === BOOTSTRAP_MASTER_EMAIL) {
      showMessage('error', 'Este e-mail já é o Proprietário Bootstrap permanente.');
      return;
    }

    await runAction(
      'add_master',
      async () => {
        await onSavePlatformMaster({
          email: normalizedEmail,
          displayName: trimmedName || 'Administrador Master',
        });
        setNewMasterEmail('');
        setNewMasterName('');
      },
      `${normalizedEmail} adicionado como Master da plataforma.`
    );
  };

  const handleSaveMasterEdit = async (email: string) => {
    const trimmedName = editMasterName.trim();
    if (!trimmedName) {
      showMessage('error', 'Informe o nome ou função do Master.');
      return;
    }
    await runAction(
      `edit_master_${email}`,
      async () => {
        await onSavePlatformMaster({ email, displayName: trimmedName });
        setEditingMasterEmail(null);
      },
      `Dados de ${email} atualizados.`
    );
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Cabeçalho */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Empresas &amp; Controle de Acesso
        </h2>
        <p className="text-sm text-slate-500 mt-1 max-w-3xl">
          Novos clientes que entrarem com Google pela primeira vez criam seu próprio ambiente de
          Administrador automaticamente pelo Onboard. Acompanhe, gerencie ou suspenda empresas e
          acessos abaixo.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl border text-sm font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          ) : (
            <Ban className="w-4 h-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* CARD 1: EMPRESAS / CLIENTES */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-900">
              Empresas / Clientes (Bancos Isolados)
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-relaxed">
              Não é necessário pré-liberar clientes: o primeiro acesso pelo Onboard já cria a
              empresa como Administrador. Você também pode criar ou ajustar empresas manualmente aqui.
            </p>
            <span className="inline-flex items-center mt-2.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold tabular-nums">
              {companies.length} empresa(s)
            </span>
          </div>
        </div>

        <form
          onSubmit={(e) => void handleCreateCompanySubmit(e)}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Nome da empresa
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.STORE_NAME_MAX}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Nome da empresa (ex.: Loja Centro)"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Gmail do Administrador Principal (opcional)
            </label>
            <input
              type="email"
              maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
              value={companyAdminEmail}
              onChange={(e) => setCompanyAdminEmail(e.target.value)}
              placeholder="Gmail do Administrador Principal"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Nome do Admin</label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
              value={companyAdminName}
              onChange={(e) => setCompanyAdminName(e.target.value)}
              placeholder="Nome do Admin"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busyKey !== null}
              className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Criar Empresa</span>
            </button>
          </div>
        </form>

        <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
          {/* Ambiente Pessoal Master */}
          <div className="px-4 py-3.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Crown className="w-4 h-4 text-amber-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900">
                  Meu Ambiente Pessoal (Master)
                </p>
                <p className="text-xs text-slate-500">
                  Exclusivo de {BOOTSTRAP_MASTER_EMAIL} — invisível para clientes
                </p>
              </div>
            </div>
            {activeStoreId === personalStoreId ? (
              <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                Em uso agora
              </span>
            ) : (
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() =>
                  void runAction(
                    'switch_personal',
                    () => onSwitchActiveStore(personalStoreId),
                    'Voltando para Meu Ambiente Pessoal (Master).'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Acessar</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              Carregando empresas...
            </div>
          ) : companies.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              Nenhuma empresa criada ainda. Preencha o nome acima e o Gmail do administrador
              principal para começar.
            </div>
          ) : (
            companies.map((company) => {
              const isEditing = editingCompanyId === company.id;
              const isConfirmingDelete = confirmDeleteCompanyId === company.id;
              const isActiveInSession = activeStoreId === company.id;
              return (
                <div
                  key={company.id}
                  className="px-4 py-3.5 bg-white flex flex-col gap-3"
                >
                  {isEditing ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                      <div className="md:col-span-4">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Nome da empresa
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.STORE_NAME_MAX}
                          value={editCompanyName}
                          onChange={(e) => setEditCompanyName(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold"
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Gmail do Administrador
                        </label>
                        <input
                          type="email"
                          maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
                          value={editCompanyAdminEmail}
                          onChange={(e) => setEditCompanyAdminEmail(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Nome do Admin
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                          value={editCompanyAdminName}
                          onChange={(e) => setEditCompanyAdminName(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold"
                        />
                      </div>
                      <div className="md:col-span-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => void handleSaveCompanyEdit(company.id)}
                          className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Salvar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCompanyId(null)}
                          className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-slate-900">{company.name}</p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              company.status === 'suspended'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {company.status === 'suspended' ? 'Suspensa' : 'Ativa'}
                          </span>
                          {isActiveInSession && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Em uso agora
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {company.adminEmail
                            ? `Admin: ${company.adminName ? `${company.adminName} · ` : ''}${company.adminEmail}`
                            : 'Sem Gmail de administrador vinculado ainda'}
                          {' · '}
                          <span className="font-mono text-slate-400">{company.id}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!isActiveInSession && (
                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() =>
                              void runAction(
                                `switch_${company.id}`,
                                () => onSwitchActiveStore(company.id),
                                `Acessando ambiente da empresa "${company.name}".`
                              )
                            }
                            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Acessar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            setEditingCompanyId(company.id);
                            setEditCompanyName(company.name);
                            setEditCompanyAdminEmail(company.adminEmail || '');
                            setEditCompanyAdminName(company.adminName || '');
                          }}
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Alterar</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            const nextStatus =
                              company.status === 'suspended' ? 'active' : 'suspended';
                            void runAction(
                              `status_${company.id}`,
                              () => onToggleCompanyStatus(company.id, nextStatus),
                              nextStatus === 'suspended'
                                ? `Empresa "${company.name}" suspensa.`
                                : `Empresa "${company.name}" reativada.`
                            );
                          }}
                          className={`px-2.5 py-1.5 border rounded-lg text-xs font-bold cursor-pointer ${
                            company.status === 'suspended'
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                        >
                          {company.status === 'suspended' ? 'Reativar' : 'Suspender'}
                        </button>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                void runAction(
                                  `del_company_${company.id}`,
                                  async () => {
                                    await onDeleteCompany(company.id);
                                    setConfirmDeleteCompanyId(null);
                                  },
                                  `Empresa "${company.name}" removida.`
                                )
                              }
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCompanyId(null)}
                              className="px-2 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-bold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCompanyId(company.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Excluir empresa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* CARD 2: USUÁRIOS GMAIL POR EMPRESA */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <MailCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Usuários Gmail por Empresa
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-relaxed">
                Vincule cada Gmail à empresa correta e defina se é Administrador Principal ou
                Usuário Secundário.
              </p>
              <div className="mt-2.5">
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="ALL">Todas ({userAccessList.length})</option>
                  <option value="individual">
                    Individual ({userAccessList.filter((u) => u.companyId === 'individual').length})
                  </option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({userAccessList.filter((u) => u.companyId === c.id).length})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => void handleAddUserAccessSubmit(e)}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">E-mail Gmail</label>
            <input
              type="email"
              maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="ex.: cliente@gmail.com"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Nome / identificação
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="Nome / identificação"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Empresa</label>
            <select
              value={newUserCompanyId}
              onChange={(e) => setNewUserCompanyId(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="individual">Individual</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Nível de Acesso
            </label>
            <select
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value as UserAccessRole)}
              className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="secondary">Secundário</option>
              <option value="admin">Administrador</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busyKey !== null}
              className="w-full px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Liberar</span>
            </button>
          </div>
        </form>

        <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
          {/* Fixed Master row */}
          <div className="px-4 py-3.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Crown className="w-4 h-4 text-amber-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 break-all">
                  {BOOTSTRAP_MASTER_EMAIL}
                </p>
                <p className="text-xs text-slate-500">
                  Proprietário Master (Bootstrap) — invisível nas listas dos clientes
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
              Master
            </span>
          </div>

          {loading ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              Carregando acessos Gmail...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              Nenhum e-mail encontrado neste filtro.
            </div>
          ) : (
            filteredUsers.map((entry) => {
              const isEditing = editingAccessEmail === entry.email;
              const isConfirmingDelete = confirmDeleteAccessEmail === entry.email;
              return (
                <div key={entry.email} className="px-4 py-3.5 bg-white">
                  {isEditing ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          E-mail
                        </label>
                        <input
                          type="text"
                          disabled
                          value={entry.email}
                          className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-xs font-mono text-slate-600"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Nome / identificação
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                          value={editAccessName}
                          onChange={(e) => setEditAccessName(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Empresa
                        </label>
                        <select
                          value={editAccessCompanyId}
                          onChange={(e) => setEditAccessCompanyId(e.target.value)}
                          className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold"
                        >
                          <option value="individual">Individual</option>
                          {companies.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">
                          Nível
                        </label>
                        <select
                          value={editAccessRole}
                          onChange={(e) => setEditAccessRole(e.target.value as UserAccessRole)}
                          className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold"
                        >
                          <option value="secondary">Secundário</option>
                          <option value="admin">Administrador</option>
                        </select>
                      </div>
                      <div className="md:col-span-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => void handleSaveAccessEdit(entry)}
                          className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Salvar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAccessEmail(null)}
                          className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-slate-900 break-all">
                            {entry.email}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              entry.role === 'admin'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {entry.role === 'admin' ? 'Administrador' : 'Secundário'}
                          </span>
                          {entry.status === 'suspended' && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Suspenso
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {entry.displayName} · Empresa:{' '}
                          <strong className="text-slate-700">
                            {getCompanyLabel(entry.companyId, entry.companyName)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            setEditingAccessEmail(entry.email);
                            setEditAccessName(entry.displayName);
                            setEditAccessCompanyId(entry.companyId);
                            setEditAccessRole(entry.role);
                          }}
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Alterar</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            const nextStatus =
                              entry.status === 'suspended' ? 'active' : 'suspended';
                            void runAction(
                              `status_access_${entry.email}`,
                              () => onToggleUserAccessStatus(entry.email, nextStatus),
                              nextStatus === 'suspended'
                                ? `Acesso de ${entry.email} suspenso.`
                                : `Acesso de ${entry.email} reativado.`
                            );
                          }}
                          className={`px-2.5 py-1.5 border rounded-lg text-xs font-bold cursor-pointer ${
                            entry.status === 'suspended'
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                        >
                          {entry.status === 'suspended' ? 'Reativar' : 'Suspender'}
                        </button>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                void runAction(
                                  `del_access_${entry.email}`,
                                  async () => {
                                    await onDeleteUserAccess(entry.email);
                                    setConfirmDeleteAccessEmail(null);
                                  },
                                  `Acesso de ${entry.email} removido.`
                                )
                              }
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAccessEmail(null)}
                              className="px-2 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-bold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAccessEmail(entry.email)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Remover acesso"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* CARD 3: ADMINISTRADORES DA PLATAFORMA (MASTER) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-900">
              Administradores da Plataforma (Master)
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-relaxed">
              Delegue acesso global de gestão da plataforma a sócios ou equipe técnica sem depender
              apenas da configuração inicial.
            </p>
            <span className="inline-flex items-center mt-2.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold tabular-nums">
              {totalMastersCount} Master(s)
            </span>
          </div>
        </div>

        <form
          onSubmit={(e) => void handleAddMasterSubmit(e)}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              E-mail Google do novo Master
            </label>
            <input
              type="email"
              maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
              value={newMasterEmail}
              onChange={(e) => setNewMasterEmail(e.target.value)}
              placeholder="E-mail Google do novo Master"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Nome / função (ex.: Sócio, CTO)
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
              value={newMasterName}
              onChange={(e) => setNewMasterName(e.target.value)}
              placeholder="Nome / função (ex.: Sócio, CTO)"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={busyKey !== null}
              className="w-full px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Adicionar Master</span>
            </button>
          </div>
        </form>

        <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
          {/* Bootstrap Master row */}
          <div className="px-4 py-3.5 bg-amber-50/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Crown className="w-4 h-4 text-amber-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 break-all">
                  {BOOTSTRAP_MASTER_EMAIL}
                </p>
                <p className="text-xs text-slate-500">Proprietário Bootstrap (permanente)</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              Bootstrap
            </span>
          </div>

          {platformMasters.map((master) => {
            const isEditing = editingMasterEmail === master.email;
            const isConfirmingDelete = confirmDeleteMasterEmail === master.email;
            return (
              <div key={master.email} className="px-4 py-3.5 bg-white">
                {isEditing ? (
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <span className="text-xs font-mono text-slate-600 shrink-0">
                      {master.email}
                    </span>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                      value={editMasterName}
                      onChange={(e) => setEditMasterName(e.target.value)}
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => void handleSaveMasterEdit(master.email)}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Salvar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMasterEmail(null)}
                        className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 break-all">
                          {master.email}
                        </p>
                        <p className="text-xs text-slate-500">{master.displayName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMasterEmail(master.email);
                          setEditMasterName(master.displayName);
                        }}
                        className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Alterar</span>
                      </button>
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() =>
                              void runAction(
                                `del_master_${master.email}`,
                                async () => {
                                  await onDeletePlatformMaster(master.email);
                                  setConfirmDeleteMasterEmail(null);
                                },
                                `${master.email} removido dos Masters.`
                              )
                            }
                            className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMasterEmail(null)}
                            className="px-2 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-bold cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMasterEmail(master.email)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Remover Master"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
