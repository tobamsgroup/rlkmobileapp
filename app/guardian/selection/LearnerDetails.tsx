import { createLearner } from '@/actions/library';
import Button from '@/components/Button';
import Container from '@/components/Container';
import Input from '@/components/Input';
import Select from '@/components/Select';
import TopBackButton from '@/components/TopBackButton';
import { Check, OutlineButton, PageTitle, Steps } from '@/components/Selection';
import { useParentalGate } from '@/context/ParentalGateContext';
import { useSelection } from '@/context/SelectionContext';
import { invalidateQueries } from '@/utils/query';
import {
  firstNameField,
  fullName,
  lastNameField,
  splitName,
} from '@/utils/learnerName';
import { showToast } from '@/utils/toast';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';

// Learner's Profile Details: checkout step 1 (assets/todo/Checkout/Choose -
// Step 12.png) and free trial step 1 (assets/todo/FreeTrial/Step1.png).
// For a paid plan the learner is created here, before payment, with the
// books picked for them. For the free trial they are created on activation.

const PRIVACY_URL = 'https://www.recycledlearningkids.com/privacy-policy';

const AGES = ['7', '8', '9', '10', '11', '12', '13', '14'];

const schema = z.object({
  firstName: firstNameField,
  lastName: lastNameField,
  username: z.string().trim().min(1, 'Username is required'),
  age: z.string().min(1, 'Age is required'),
  gender: z.string().min(1, 'Please select a gender'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});

type FormData = z.infer<typeof schema>;

const LearnerDetails = () => {
  const { openExternalLink } = useParentalGate();
  const {
    flow,
    learner,
    setLearner,
    selected,
    kid,
    setKid,
    trialBook,
    push,
    goTo,
  } = useSelection();
  const isTrial = flow === 'trial';
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      ...splitName(learner.name),
      username: learner.username,
      age: learner.age ? String(learner.age) : '',
      gender: learner.gender,
      password: learner.password,
    },
  });

  const onSubmit = async (data: FormData) => {
    if (!consent) {
      setConsentError(true);
      return;
    }
    const { firstName, lastName, ...rest } = data;
    const draft = {
      ...rest,
      name: fullName(firstName, lastName),
      age: Number(data.age),
    };
    setLearner(draft);

    // Free trial: pick the trial book next (unless it came with "Try for
    // free" on a book), then review
    if (isTrial) {
      if (trialBook) goTo('/guardian/selection/FreeTrialReview');
      else push('/guardian/selection/Catalogue');
      return;
    }

    setLoading(true);
    try {
      // Already created on an earlier visit to this step
      const created =
        kid ??
        (await createLearner({
          ...draft,
          selectedSeriesIds: selected.map((b) => b._id),
        }));
      setKid({ _id: created._id, name: created.name ?? draft.name });
      invalidateQueries('guardian-kids');
      invalidateQueries('guardian');
      push('/guardian/selection/Checkout');
    } catch (e: any) {
      showToast(
        'error',
        e?.response?.data?.message ?? 'Could not create the learner profile',
      );
    }
    setLoading(false);
  };

  return (
    <Container scrollable backgroundColor="#DBEFDC">
      <View className="px-6 pt-5 pb-10">
        <TopBackButton />
        <PageTitle
          title="Check Out"
          subtitle="Just one step to go! Review your selected plan before checkout."
        />
        <Steps current={1} />

        <View className="bg-white rounded-[24px] px-4 py-5 mt-6">
          <Text className="text-[18px] font-sansSemiBold text-dark">
            Learner’s Profile Details
          </Text>
          {!isTrial && (
            <Text className="text-[16px] font-sans text-dark leading-[24px] mt-2">
              Enter the learner details to link their profile to your selected
              subcription
            </Text>
          )}
          <View className="h-px bg-[#EDEDED] mt-3 mb-6" />

          <Input
            control={control}
            name="firstName"
            label="Learner's First Name"
            wrapperClassName="mb-6"
            error={errors.firstName?.message}
          />
          <Input
            control={control}
            name="lastName"
            label="Learner's Last Name"
            wrapperClassName="mb-6"
            error={errors.lastName?.message}
          />
          <Input
            control={control}
            name="username"
            label="Unique Username"
            wrapperClassName="mb-6"
            error={errors.username?.message}
          />
          <Select
            label="Age"
            options={AGES}
            value={watch('age')}
            onChange={(v) => setValue('age', v, { shouldValidate: true })}
            wrapperClassname="mb-6"
            error={errors.age?.message}
          />
          <Select
            label="Gender"
            options={['Male', 'Female']}
            value={watch('gender')}
            onChange={(v) => setValue('gender', v, { shouldValidate: true })}
            wrapperClassname="mb-6"
            error={errors.gender?.message}
          />
          <Input
            control={control}
            name="password"
            type="password"
            label="Password"
            error={errors.password?.message}
          />
          <Text className="text-[14px] font-sans text-[#474348] leading-[21px] mt-3">
            Password must be at least 8 characters long
          </Text>

          <Pressable
            onPress={() => {
              setConsent((v) => !v);
              setConsentError(false);
            }}
            className="flex-row gap-3 mt-6"
          >
            <Check
              checked={consent}
              size={24}
              borderColor={consentError ? '#DE2121' : '#918E91'}
            />
            <Text className="flex-1 text-[12px] font-sans text-dark leading-[18px]">
              I confirm I’m authorised to create this learner profile and agree
              to the{' '}
              <Text
                onPress={() => openExternalLink(PRIVACY_URL)}
                className="text-[#1671D9] underline"
              >
                Children’s Privacy Notice
              </Text>
              .
            </Text>
          </Pressable>

          <Button
            className="mt-6"
            loading={loading}
            text={isTrial ? 'CONTINUE' : 'CONTINUE TO PAYMENT'}
            onPress={() => handleSubmit(onSubmit)()}
          />
          <OutlineButton
            text="BACK"
            onPress={() => router.back()}
            className="mt-4"
          />
        </View>
      </View>
    </Container>
  );
};

export default LearnerDetails;
