import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../core/store/auth-context';
import BookingPage from './BookingPage';
import { getPublicProvider, getProviderAvailability, listProviderSchedule } from '../services/providers.service';

vi.mock('../services/providers.service', () => ({
  getProviderAvailability: vi.fn(),
  getPublicProvider: vi.fn(),
  listProviderSchedule: vi.fn(),
}));

describe('BookingPage visitor access', () => {
  let container;
  let root;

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

  it('requires an account before showing booking options or loading availability', async () => {
    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/profissionais/12/agendar/34']}>
            <Routes>
              <Route path="/profissionais/:providerId/agendar/:serviceId" element={<BookingPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );
    });

    expect(container.textContent).toContain('Crie uma conta para agendar');
    expect(container.textContent).not.toContain('Escolha uma data e um horário.');
    expect(container.querySelector('a[href="/cadastro"]')?.textContent).toBe('Criar conta');
    expect(container.querySelector('a[href="/login"]')?.textContent).toBe('Entrar');
    expect(getPublicProvider).not.toHaveBeenCalled();
    expect(listProviderSchedule).not.toHaveBeenCalled();
    expect(getProviderAvailability).not.toHaveBeenCalled();
  });
});
