import { useState } from 'react';
import { Link } from 'react-router';
import Meter from '../components/Meter.jsx';
import { Field, Logo } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';

const ROLES = [
  { id: 'PATIENT', label: 'A patient' },
  { id: 'DOCTOR', label: 'A doctor' },
];

const COPY = {
  login: {
    title: 'Log in',
    intro: 'Welcome back. Your logbook is waiting.',
    submit: 'Log in',
    busy: 'Logging in…',
    switchText: 'New here?',
    switchLink: 'Create an account',
    switchTo: '/register',
  },
  register: {
    title: 'Create your account',
    intro: 'It takes less than a minute.',
    submit: 'Create account',
    busy: 'Creating account…',
    switchText: 'Already have an account?',
    switchLink: 'Log in',
    switchTo: '/login',
  },
};

function validate(isRegister, { name, email, password }) {
  const errors = {};
  if (isRegister && !name.trim()) errors.name = 'Please enter your name.';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Please enter a valid email address.';
  if (!password) errors.password = 'Please enter your password.';
  else if (isRegister && password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  return errors;
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const copy = COPY[mode];
  const { setUser } = useAuth();
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    role: 'PATIENT',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const fieldProps = (name) => ({
    id: name,
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: undefined });
    },
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const found = validate(isRegister, values);
    setErrors(found);
    setFormError('');
    const [firstInvalid] = Object.keys(found);
    if (firstInvalid) {
      form.elements[firstInvalid].focus();
      return;
    }

    setBusy(true);
    try {
      const { email, password } = values;
      const body = isRegister ? values : { email, password };
      setUser((await api(`/auth/${mode}`, { method: 'POST', body })).user);
    } catch (error) {
      setErrors(error.fields);
      if (Object.keys(error.fields).length === 0) setFormError(error.message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-between gap-10 bg-plum-900 p-8 text-white sm:p-12">
        <Logo className="text-3xl" />
        <div className="hidden pb-10 sm:block"><Meter value={104} /></div>
        <p className="display text-3xl sm:text-4xl">Four readings a day, all in one place.</p>
      </section>
      <main className="grid place-items-center p-5 pb-10 sm:p-12">
        <form className="card w-full max-w-md space-y-5 sm:p-8" onSubmit={handleSubmit} noValidate>
          <div>
            <h1 className="display text-4xl sm:text-5xl">{copy.title}</h1>
            <p className="mt-2 text-plum-900/70">{copy.intro}</p>
          </div>
          {isRegister && (
            <>
              <fieldset>
                <legend className="label">I am</legend>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map((role) => (
                    <label key={role.id} className="slot">
                      <input
                        type="radio"
                        name="role"
                        className="sr-only"
                        value={role.id}
                        checked={values.role === role.id}
                        onChange={() => setValues({ ...values, role: role.id })}
                      />
                      {role.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Name" autoComplete="name" {...fieldProps('name')} />
            </>
          )}
          <Field label="Email" type="email" autoComplete="email" {...fieldProps('email')} />
          <Field
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            hint={isRegister ? 'At least 8 characters.' : undefined}
            action={
              <button
                type="button"
                className="text-link text-base"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            }
            {...fieldProps('password')}
          />
          <div role="alert">{formError && <p className="error">{formError}</p>}</div>
          <button type="submit" className="btn btn-plum w-full text-xl" disabled={busy}>
            {busy ? copy.busy : copy.submit}
          </button>
          <p className="text-center">
            {copy.switchText} <Link to={copy.switchTo} className="text-link">{copy.switchLink}</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
