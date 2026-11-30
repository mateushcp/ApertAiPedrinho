import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer, DefaultTheme, Theme, LinkingOptions } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from '../screens/Login/LoginScreen';
import SignUpScreen from '../screens/SignUp/SignUpScreen';
import AccountScreen from '../screens/Account/AccountScreen';
import HomeScreen from '../screens/Home/HomeScreen';
import SearchFlowScreen from '../screens/Search/SearchFlowScreen';
import VideosScreen from '../screens/Videos/VideosScreen';
import AddFavoriteScreen from '../screens/Favorites/AddFavoriteScreen';
import { useAuth } from '../contexts/AuthContext';
import { COLORS } from '../utils/constants';

export type VideosRouteParams = {
  stateId: string;
  stateLabel: string;
  cityId: string;
  cityLabel: string;
  arenaId: string | number;
  arenaName: string;
  subcourt: string;
};

export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  Account: undefined;
  Home: undefined;
  SearchFlow: undefined;
  Videos: VideosRouteParams;
  AddFavorite: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

// Deep links: apertai://buscar, apertai://videos?stateId=mg&cityLabel=...&arenaName=...&subcourt=...
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['apertai://'],
  config: {
    screens: {
      Login: 'login',
      SignUp: 'cadastro',
      Home: '',
      SearchFlow: 'buscar',
      Videos: 'videos',
      Account: 'conta',
      AddFavorite: 'favoritar',
    },
  },
};

const navTheme: Theme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.background,
    card: COLORS.backgroundCard,
    text: COLORS.text,
    border: COLORS.border,
    primary: COLORS.primary,
    notification: COLORS.error,
  },
};

const RootNavigator: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme} linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="SearchFlow" component={SearchFlowScreen} />
            <Stack.Screen name="Videos" component={VideosScreen} />
            <Stack.Screen name="Account" component={AccountScreen} />
            <Stack.Screen
              name="AddFavorite"
              component={AddFavoriteScreen}
              options={{ presentation: 'modal' }}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
