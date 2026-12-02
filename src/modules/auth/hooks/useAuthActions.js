import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../core/http/http-error';
import { ROUTE_PATHS, getDashboardPathForAccountType } from '../../../core/router/paths';
import { useAuth } from '../../../core/store/use-auth';
import { loginUser, registerUser } from '../services/auth.service';

const PENDING_RETURN_TO_KEY = 'agendamento-web/pending-return-to';
const PENDING_RETURN_TO_SAVED_AT_KEY = 'agendamento-web/pending-return-to-saved-at';
const PENDING_RETURN_TO_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const isInternalPath = (path) => typeof path === 'string'
  && path.startsWith('/')
  && !path.startsWith('//');

const savePendingReturnTo = (path) => {
  if (!isInternalPath(path)) {
    window.localStorage.removeItem(PENDING_RETURN_TO_KEY);
    window.localStorage.removeItem(PENDING_RETURN_TO_SAVED_AT_KEY);
    return;
  }

  window.localStorage.setItem(PENDING_RETURN_TO_KEY, path);
  window.localStorage.setItem(PENDING_RETURN_TO_SAVED_AT_KEY, String(Date.now()));
};

const consumePendingReturnTo = () => {
  const path = window.localStorage.getItem(PENDING_RETURN_TO_KEY);
  const savedAt = Number(window.localStorage.getItem(PENDING_RETURN_TO_SAVED_AT_KEY));
  window.localStorage.removeItem(PENDING_RETURN_TO_KEY);
  window.localStorage.removeItem(PENDING_RETURN_TO_SAVED_AT_KEY);

  if (!isInternalPath(path) || !Number.isFinite(savedAt)) return null;
  const age = Date.now() - savedAt;
  return age >= 0 && age <= PENDING_RETURN_TO_MAX_AGE ? path : null;
};

export function useAuthActions() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorPayload, setErrorPayload] = useState(null);

  const submitLogin = async (values) => {
    setIsSubmitting(true);
    setErrorMessage('');
    setErrorPayload(null);

    try {
      const payload = await loginUser(values);
      auth.login({ token: payload.access_token, user: payload.usuario });
      const returnTo = location.state?.from;
      const stateDestination = typeof returnTo === 'string' ? returnTo : returnTo?.pathname;
      const pendingDestination = consumePendingReturnTo();
      const destination = isInternalPath(stateDestination) ? stateDestination : pendingDestination;
      navigate(destination || getDashboardPathForAccountType(payload?.usuario?.tipo_conta), { replace: true });
      return true;
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Falha ao realizar login.'));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitRegister = async (values) => {
    setIsSubmitting(true);
    setErrorMessage('');
    setErrorPayload(null);

    try {
      const payload = await registerUser(values);
      savePendingReturnTo(location.state?.from);
      navigate(ROUTE_PATHS.emailVerification, {
        replace: true,
        state: {
          email: values.email,
          message: payload?.message || payload?.mensagem || 'Conta criada. Verifique seu e-mail para ativar o acesso.',
          from: location.state?.from,
        },
      });
      return { succeeded: true };
    } catch (error) {
      setErrorPayload(error?.payload || null);
      setErrorMessage(getErrorMessage(error, 'Não foi possível criar a conta.'));
      return { succeeded: false, errorPayload: error?.payload || null };
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    errorMessage,
    errorPayload,
    isSubmitting,
    submitLogin,
    submitRegister,
  };
}
