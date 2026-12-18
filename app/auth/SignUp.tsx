import { resendOTP, teacherSignup, verifyOtp } from '@/actions';
import { ICONS } from '@/assets/icons';
import { IMAGES } from '@/assets/images';
import Button from '@/components/Button';
import Container from '@/components/Container';
import { SimpleInput } from '@/components/Input';
import OtpInput from '@/components/OtpInput';
import Stepper from '@/components/Stepper';
import { maskEmail } from '@/utils';
import { scaleWidth } from '@/utils/scale';
import { showToast } from '@/utils/toast';
import Octicons from '@expo/vector-icons/Octicons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { twMerge } from 'tailwind-merge';
import { z } from 'zod';
import { useParentalGate } from '@/context/ParentalGateContext';

const RegisterSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(50),
  lastName: z.string().trim().min(1, 'Enter your last name').max(50),
  email: z.email().min(1, 'Enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(
      /[@$!%*?&#]/,
      'Password must contain at least one special character',
    ),
});

const NO_ERRORS = { firstName: '', lastName: '', email: '', password: '' };

const SignUp = () => {
  const { openExternalLink } = useParentalGate();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState('email');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState(NO_ERRORS);
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(0);

  const handleSubmit = async () => {
    const result = RegisterSchema.safeParse({
      firstName,
      lastName,
      email,
      password,
    });
    if (!result.success) {
      const errorData = { ...NO_ERRORS };
      result.error.issues.forEach((err) => {
        const field = err.path[0] as keyof typeof NO_ERRORS;
        if (field in errorData && !errorData[field]) {
          errorData[field] = err.message;
        }
      });
      // Shows the errors (they used to be cleared straight after being set)
      setErrors(errorData);
      return;
    } else {
      setErrors(NO_ERRORS);
      setLoading(true);
      const payload = {
        ...result.data,
        role: 'teacher',
      };
      try {
        await teacherSignup(payload);
        // showToast('success', 'OTP Sent successfully!');
        setMode('otp');
      } catch (error: any) {
        console.log({ error: error?.response });
        alert(error?.response?.data?.message || 'An error occured');
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (countdown > 0) {
      //@ts-ignore
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  const resendOtp = async () => {
    if (countdown > 0) return;
    if (!email) {
      return showToast('error', 'Email is required');
    }
    try {
      setCountdown(60);
      await resendOTP({ email, otpType: 'email' });
      showToast('success', 'OTP resent successfully');
    } catch (error: any) {
      console.error(error);
      if (error?.response?.status === 400) {
        showToast('error', `${error?.response?.data?.message}`);
      } else {
        showToast('error', 'An error occurred');
      }
    }
  };

  const submitOTP = async () => {
    if (otp.length < 6) {
      showToast('error', 'Incomplete OTP');
      return;
    }
    if (!email) {
      return showToast('error', 'Email is required');
    }

    const payload = {
      email,
      otpType: 'email',
      otp,
    };
    setLoading(true);

    try {
      setCountdown(60);
      await verifyOtp(payload);
      showToast('success', 'Account Created Successfully');
      setStep(2);
    } catch (error: any) {
      showToast(
        'error',
        error?.response?.data?.message ||
          'An error occurred while verifying OTP',
      );
    }
    setLoading(false);
  };

  const passwordChecks = useMemo(() => {
    return {
      minLength: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      specialChar: /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\;'/`~]/.test(password),
      number: /[0-9]/.test(password),
    };
  }, [password]);

  const isPasswordValid = Object.values(passwordChecks).every(Boolean);
  return (
    <Container backgroundColor="#FAFDFF" scrollable edges={['top']}>
      <View className="px-6 py-5">
        <Pressable
          style={{ width: scaleWidth(32), height: scaleWidth(32) }}
          className="w-8 h-8 rounded-full border-[#EFEFF3] border items-center justify-center mb-6"
          onPress={() => router.back()}
        >
          <ICONS.ChevronLeft width={14} height={14} />
        </Pressable>
        {mode === 'email' && (
          <>
            <Text className="text-center font-sansSemiBold text-[24px] text-dark ">
              Let's Set Up Your Parent Account.
            </Text>
            <Text className="text-center mt-3 text-[#474348] leading-[1.5] font-sans text-[16px] mb-10">
              Please use your email to create your account and link a child’s
              learning journey.
            </Text>

            <SimpleInput
              value={firstName}
              handleChange={setFirstName}
              name="firstName"
              label="First Name"
              wrapperClassName="mb-8"
              error={errors.firstName}
            />
            <SimpleInput
              value={lastName}
              handleChange={setLastName}
              name="lastName"
              label="Last Name"
              wrapperClassName="mb-8"
              error={errors.lastName}
            />
            <SimpleInput
              value={email}
              handleChange={setEmail}
              name="email"
              label="Email Address"
              error={errors.email}
            />
            <SimpleInput
              value={password}
              handleChange={setPassword}
              type="password"
              name="email"
              label="Password"
              wrapperClassName="mt-8 mb-4"
              error={errors.password}
            />
            <View>
              <Text className="font-sansMedium text-[#221D23] mb-4">
                Password must include:
              </Text>
              <PasswordRule
                label="At least 8 characters"
                passed={passwordChecks.minLength}
              />
              <PasswordRule
                label="Uppercase"
                passed={passwordChecks.uppercase}
              />
              <PasswordRule
                label="Lowercase"
                passed={passwordChecks.lowercase}
              />
              <PasswordRule
                label="Special character"
                passed={passwordChecks.specialChar}
              />
              <PasswordRule label="Number" passed={passwordChecks.number} />
            </View>
            <Button
              loading={loading}
              onPress={handleSubmit}
              disabled={!isPasswordValid}
              className="my-8"
              text="SIGN UP"
            />

            <Text className="text-center text-[16px] font-sansMedium text-[#6C686C]">
              Already have an account?{' '}
              <Text
                onPress={() => router.navigate('/auth/ProfileSelection')}
                className="text-primary font-sansSemiBold text-[16px]"
              >
                LOG IN
              </Text>
            </Text>

            <Text className="font-sans text-[#6C686C] text-[14px] text-center mt-6">
              By signing up, you agree to our{' '}
              <Text
                onPress={() =>
                  openExternalLink(
                    'https://www.recycledlearningkids.com/terms-and-conditions',
                  )
                }
                className="text-[#004D99] underline"
              >
                Terms of Use
              </Text>{' '}
              and{' '}
              <Text
                onPress={() =>
                  openExternalLink(
                    'https://www.recycledlearningkids.com/privacy-policy',
                  )
                }
                className="text-[#004D99] underline"
              >
                Privacy Policy
              </Text>
            </Text>
          </>
        )}
        {mode !== 'email' && (
          <>
            <Stepper totalStep={2} currentStep={step} />
            {step === 1 && (
              <View className="items-center justify-center mt-10">
                <Image
                  style={{ width: scaleWidth(213), height: scaleWidth(213) }}
                  className=""
                  source={IMAGES.AuthStep}
                />
                <Text className="text-dark text-[24px] font-sansSemiBold ">
                  Verify Your Account
                </Text>
                <Text className="text-center text-[16px] text-[#474348] font-sans leading-[1.5] mt-2 mb-8">
                  We’ve sent a 6-digit code to your email address{' '}
                  {maskEmail(email)} Enter the code below to password.
                </Text>
                <OtpInput onComplete={(otp) => setOtp(otp)} />
                <Button
                  loading={loading}
                  onPress={submitOTP}
                  className="my-8 w-full"
                  text="VERIFY NOW"
                />
                <Text className="text-center text-[14px] font-sansMedium text-[#6C686C]">
                  Didn’t receive a code?{' '}
                  <Text
                    onPress={resendOtp}
                    className="text-primary font-sansSemiBold text-[14px]"
                  >
                    {countdown > 0
                      ? `Resend available in ${countdown}s`
                      : 'RESEND OTP'}
                  </Text>
                </Text>
              </View>
            )}
            {step === 2 && (
              <View className="items-center justify-center mt-10">
                <Text className="text-dark text-[24px] font-sansSemiBold ">
                  Verification Successful!
                </Text>
                <Text className="text-center text-[16px] text-[#474348] font-sans leading-[1.5] mt-2 mb-8">
                  Your account has been successfully verified. You can now log
                  in to set up your profile and create your child’s profile to
                  get started.
                </Text>
                <View className="bg-[#DBEFDC80] rounded-[80px]">
                  <Image
                    style={{ width: scaleWidth(213), height: scaleWidth(213) }}
                    className=""
                    source={IMAGES.AuthSucess}
                  />
                </View>
                <Button
                  onPress={() => router.navigate('/auth/Login?profile=adult')}
                  className="my-8 w-full"
                  text="LOG IN"
                />

                <Text
                  onPress={() => router.back()}
                  className="text-primary font-sansSemiBold text-[14px]"
                >
                  SKIP FOR NOW
                </Text>
              </View>
            )}
          </>
        )}
      </View>
    </Container>
  );
};

export function PasswordRule({
  label,
  passed,
}: {
  label: string;
  passed: boolean;
}) {
  return (
    <View className="flex-row items-center gap-2 mb-3">
      <Octicons
        name="check-circle"
        size={16}
        color={passed ? '#337535' : '#6C686C'}
      />
      <Text
        className={twMerge(
          'font-sans',
          passed ? 'text-[#337535]' : 'text-[#6C686C]',
        )}
      >
        {label}
      </Text>
    </View>
  );
}

export default SignUp;
