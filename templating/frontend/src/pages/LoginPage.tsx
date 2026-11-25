import { Button, Form } from 'react-bootstrap';
import { isAxiosError } from 'axios';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import type { User } from '../api';

export function LoginPage() {
  return <section className="page guest-form-page" aria-labelledby="login-title">
    <h1 id="login-title">Войти</h1>
    <Form onSubmit={(event) => event.preventDefault()}>
      <fieldset disabled>
        <Form.Group controlId="login-username"><Form.Label>Имя пользователя</Form.Label><Form.Control name="username" autoComplete="username" disabled /></Form.Group>
        <Form.Group controlId="login-password"><Form.Label>Пароль</Form.Label><Form.Control name="password" type="password" autoComplete="current-password" disabled /></Form.Group>
        <Button className="btn-apply" variant="" type="submit" disabled>Войти</Button>
      </fieldset>
    </Form>
  </section>;
}

export function SessionPage({ onSessionChange }: { onSessionChange: () => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get<User>('/users/me', { signal: controller.signal })
      .then(({ data }) => setUser(data))
      .catch((reason: unknown) => {
        if (!controller.signal.aborted && (!isAxiosError(reason) || reason.response?.status !== 401)) {
          setError('Не удалось проверить текущую сессию');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setPending(false); });
    return () => controller.abort();
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      const { data } = await api.post<User>('/users/login', {
        username: values.get('username'), password: values.get('password'),
      });
      setUser(data);
      onSessionChange();
    } catch (reason) {
      setError(isAxiosError(reason) && reason.response?.status === 401 ?
        'Неверное имя пользователя или пароль' : 'Не удалось войти');
    } finally {
      setPending(false);
    }
  }

  async function logout() {
    setPending(true);
    setError('');
    try {
      await api.post('/users/logout');
      setUser(null);
      onSessionChange();
    } catch {
      setError('Не удалось выйти');
    } finally {
      setPending(false);
    }
  }

  return <section className="page guest-form-page" aria-labelledby="session-title">
    <h1 id="session-title">{user ? 'Аккаунт' : 'Войти'}</h1>
    {error && <p role="alert">{error}</p>}
    {user ? <>
      <p>{user.username}</p>
      <Button className="btn-apply" variant="" type="button" onClick={logout} disabled={pending}>Выйти</Button>
    </> : <Form onSubmit={login}>
      <fieldset disabled={pending}>
        <Form.Group controlId="login-username"><Form.Label>Имя пользователя</Form.Label>
          <Form.Control name="username" autoComplete="username" required minLength={3} maxLength={100} />
        </Form.Group>
        <Form.Group controlId="login-password"><Form.Label>Пароль</Form.Label>
          <Form.Control name="password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} />
        </Form.Group>
        <Button className="btn-apply" variant="" type="submit">Войти</Button>
      </fieldset>
    </Form>}
  </section>;
}
