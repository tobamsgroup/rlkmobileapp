import { recommendedPlan, useSelection } from '@/context/SelectionContext';
import { Redirect } from 'expo-router';
import React from 'react';

// Checkout step 2. Until the new checkout (periods, payment options) is
// built with the final prices, payment goes through the existing plan
// screen: Stripe on Android, Apple IAP on iOS.
const Checkout = () => {
  const { kid, plan, selected } = useSelection();
  if (!kid) return <Redirect href="/guardian/GetStarted" />;
  return (
    <Redirect
      href={{
        pathname: '/guardian/ConfirmPlan',
        params: {
          planId: plan ?? recommendedPlan(selected.length),
          kid: kid._id,
        },
      }}
    />
  );
};

export default Checkout;
