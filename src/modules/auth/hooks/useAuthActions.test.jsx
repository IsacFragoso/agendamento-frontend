import { act, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../core/store/auth-context';
import { useAuthActions } from './useAuthActions';
import { loginUser, registerUser } from '../services/auth.service';

vi.mock('../services/auth.service', () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

function ActionsProbe({ onReady }) {
  const actions = useAuthActions();

  useEffect(() => {
    onReady(actions);
  }, [actions, onReady]);

  return null;
}

function LocationProbe({ onChange }) {
  const location = useLocation();

  useEffect(() => {
    onChange(`${location.pathname}${location.search}`);
  }, [location, onChange]);

  return null;
}

describe('auth return path after booking registration', () => {
  let container;
  let root;
  let actions;
  let currentPath;

  const renderAuthFlow = async (initialEntry) => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[initialEntry]}>
          <AuthProvider>
            <ActionsProbe onReady={(value) => { actions = value; }} />
            <LocationProbe onChange={(value) => { currentPath = value; }} />
          </AuthProvider>
        </MemoryRouter>,
      );
    });
  };

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    localStorage.clear();
  });

  it('returns to the booking page after registration and login lose router state', async () => {
    const bookingPath = '/profissionais/12/agendar/34';
    registerUser.mockResolvedValue({ message: 'Conta criada.' });
    loginUser.mockResolvedValue({
      access_token: 'test-token',
      usuario: { id_usuario: 5, tipo_conta: 'CLIENTE' },
    });

    await renderAuthFlow({
      pathname: '/cadastro',
      state: { from: bookingPath },
    });
    await act(async () => {
      await actions.submitRegister({ email: 'cliente@example.com' });
    });
    expect(currentPath).toBe('/verificar-email');

    await act(async () => root.unmount());
    root = createRoot(container);
    await renderAuthFlow('/login');
    await act(async () => {
      await actions.submitLogin({ email: 'cliente@example.com', senha: 'senha-segura' });
    });

    expect(currentPath).toBe(bookingPath);
    expect(localStorage.getItem('agendamento-web/pending-return-to')).toBeNull();
  });
});
