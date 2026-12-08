import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import TransferScreen from './src/TransferScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <TransferScreen />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
