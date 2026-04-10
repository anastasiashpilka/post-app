import { Drawer } from 'expo-router/drawer';
import React from 'react';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import CustomDrawerContent from '../../components/CustomDrawerContent';
import { useTheme } from '../../contexts/ThemeContext';

export default function DrawerLayout() {
    const { colors } = useTheme();
    return (
        <Drawer
            drawerContent={(props: DrawerContentComponentProps) => <CustomDrawerContent {...props} />}
            screenOptions={{
                headerShown: false,
                drawerStyle: {
                    width: '85%',
                    backgroundColor: colors.surface,
                    shadowColor: '#000',
                    shadowOffset: { width: 8, height: 0 },
                    shadowOpacity: 0.35,
                    shadowRadius: 24,
                    elevation: 24,
                },
                drawerType: 'front',
                overlayColor: 'rgba(0,0,0,0)',
                swipeEnabled: true,
            }}
        >
            <Drawer.Screen
                name="index"
                options={{
                    drawerLabel: 'Home',
                    title: 'Draft',
                }}
            />
        </Drawer>
    );
}
