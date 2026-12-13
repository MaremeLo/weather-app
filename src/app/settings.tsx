import { useAuth } from '@/context/AuthContext';
import { TempUnit, ThemeMode, useSettings } from '@/context/SettingsContext';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';

const THEMES: { label: string; value: ThemeMode }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

const UNITS: { label: string; value: TempUnit }[] = [
  { label: '°C · km/h', value: 'C' },
  { label: '°F · mph', value: 'F' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, themeMode, setThemeMode, unit, setUnit, alertsEnabled, setAlertsEnabled } =
    useSettings();

  // Turning alerts off removes this user's push tokens so the server stops sending to them.
  // Turning them on again re-registers the token the next time the app opens.
  const toggleAlerts = async (value: boolean) => {
    setAlertsEnabled(value);
    if (!value && user) {
      await supabase.from('push_tokens').delete().eq('user_id', user.id);
    }
  };

  const Option = ({
    label,
    active,
    onPress,
  }: {
    label: string;
    active: boolean;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.option,
        { borderColor: colors.border, backgroundColor: colors.card },
        active && { backgroundColor: colors.primary, borderColor: colors.primary },
      ]}
    >
      <Text style={{ color: active ? '#fff' : colors.text, fontWeight: active ? '600' : '400' }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>Close</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.label, { color: colors.subtext }]}>Theme</Text>
      <View style={styles.optionRow}>
        {THEMES.map((t) => (
          <Option key={t.value} label={t.label} active={themeMode === t.value} onPress={() => setThemeMode(t.value)} />
        ))}
      </View>

      <Text style={[styles.label, { color: colors.subtext }]}>Units</Text>
      <View style={styles.optionRow}>
        {UNITS.map((u) => (
          <Option key={u.value} label={u.label} active={unit === u.value} onPress={() => setUnit(u.value)} />
        ))}
      </View>

      <Text style={[styles.label, { color: colors.subtext }]}>Notifications</Text>
      <View style={[styles.switchRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={{ color: colors.text, flex: 1 }}>Weather alerts for my favorite cities</Text>
        <Switch value={alertsEnabled} onValueChange={toggleAlerts} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 24, fontWeight: 'bold' },
  label: { fontSize: 13, marginTop: 24, marginBottom: 8 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap' },
  option: {
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
});