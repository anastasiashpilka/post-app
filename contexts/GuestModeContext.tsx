import React, { createContext, useContext } from 'react';

interface GuestModeContextType {
    showLogin: () => void;
}

export const GuestModeContext = createContext<GuestModeContextType>({ showLogin: () => {} });
export const useGuestMode = () => useContext(GuestModeContext);
