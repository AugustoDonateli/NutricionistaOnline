import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, colors, font, useIsWide, type IconName } from '@/ui';

function tabIcon(name: IconName, active: IconName) {
  return ({ focused, color }: { focused: boolean; color: unknown }) => <Icon name={focused ? active : name} size={23} color={String(color)} />;
}

export default function TabsLayout() {
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', fontFamily: font.family },
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarStyle: wide
          ? { backgroundColor: colors.surface, borderRightColor: colors.border, minWidth: 96 }
          : { backgroundColor: colors.surface, borderTopColor: colors.border, height: 60 + insets.bottom, paddingTop: 6 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoje', tabBarIcon: tabIcon('today-outline', 'today') }} />
      <Tabs.Screen name="cardapio" options={{ title: 'Cardápio', tabBarIcon: tabIcon('restaurant-outline', 'restaurant') }} />
      <Tabs.Screen
        name="registrar"
        options={{
          title: 'Registrar',
          tabBarIcon: ({ focused }) => (
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: focused ? colors.primaryDark : colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: wide ? 0 : -14,
                borderWidth: 3,
                borderColor: colors.surface,
              }}
            >
              <Icon name="add" size={28} color={colors.white} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="progresso" options={{ title: 'Progresso', tabBarIcon: tabIcon('trending-down-outline', 'trending-down') }} />
      <Tabs.Screen name="coach" options={{ title: 'Coach', tabBarIcon: tabIcon('chatbubble-ellipses-outline', 'chatbubble-ellipses') }} />
    </Tabs>
  );
}
