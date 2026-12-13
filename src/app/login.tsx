import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function LoginScreen() {
  const { signIn, signUp } = useAuth();
  const { colors } = useSettings();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async () => {
    setMessage('');
    if (!email || !password) {
      setMessage('Please enter your email and password.');
      return;
    }
    if (isSignUp && !name.trim()) {
      setMessage('Please enter your name.');
      return;
    }
    setBusy(true);
    const error = isSignUp
      ? await signUp(email.trim(), password, name)
      : await signIn(email.trim(), password);
    setBusy(false);

    if (error) {
      setMessage(error);
    } else if (isSignUp) {
      setMessage('Account created. Now log in.');
      setIsSignUp(false);
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.primary }]}>Weather App</Text>
      <Text style={[styles.subtitle, { color: colors.subtext }]}>
        {isSignUp ? 'Create an account' : 'Welcome back'}
      </Text>

      {isSignUp ? (
        <TextInput
          style={inputStyle}
          placeholder="Your name"
          placeholderTextColor={colors.subtext}
          value={name}
          onChangeText={setName}
        />
      ) : null}
      <TextInput
        style={inputStyle}
        placeholder="Email"
        placeholderTextColor={colors.subtext}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={inputStyle}
        placeholder="Password"
        placeholderTextColor={colors.subtext}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {message ? <Text style={[styles.message, { color: colors.danger }]}>{message}</Text> : null}

      <TouchableOpacity
        style={[styles.button, { backgroundColor: colors.primary }]}
        onPress={handleSubmit}
        disabled={busy}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>{isSignUp ? 'Sign up' : 'Log in'}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
        <Text style={[styles.link, { color: colors.primary }]}>
          {isSignUp ? 'Already have an account? Log in' : 'No account? Sign up'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 32, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 32 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  message: { textAlign: 'center', marginBottom: 8 },
  button: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { textAlign: 'center', marginTop: 16 },
});