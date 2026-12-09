import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigation } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { paths } from '@/routes/paths';
import { ApiError } from '@/shared/api/api-error';
import { useHttpClient } from '@/shared/api/api-context';
import { session } from '@/shared/session/session';
import { Button } from 'antd';
import { AuthField as Field, AuthInput } from '../../components/AuthFields';
import { usePageEntrance } from '@/shared/ui/ce/usePageEntrance';
import { sendRegistrationOtp } from '../../api/auth.api';
import { registrationDraft } from '../../model/registration-draft';
import { withAuthReturn } from '../../model/post-login-path';
import { recoveryState } from '../../model/recovery-state';
import { signupSchema } from '../model/signup.schema';
import type { SignupForm } from '../model/signup.schema';
import styles from './SignupPage.module.css';
import authStyles from '../../components/AuthScreen.module.css';

export function SignupPage(): React.JSX.Element {
  const root = usePageEntrance('signup');
  const http = useHttpClient(), navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  const leaving = navigation.state !== 'idle' && navigation.location.pathname !== paths.signup;
  const pending = useRef(false), active = useRef(false), request = useRef<AbortController | null>(null);
  const [visible, setVisible] = useState(false), [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: registrationDraft.read() ?? { fullname: '', email: '', yob: '', phone: '', password: '' },
  });
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; request.current?.abort(); };
  }, []);
  useEffect(() => {
    // Lazy routing can keep this Page mounted after the user has chosen to leave.
    if (leaving) request.current?.abort();
  }, [leaving]);
  const sendOtp = async (fields: SignupForm) => {
    setError(null);
    const revision = session.read().revision;
    recoveryState.clear();
    const controller = new AbortController();
    request.current = controller;
    try {
      const draft = registrationDraft.read();
      const reuse = draft?.email === fields.email && draft.otpExpiresAt > Date.now();
      const verifyPath = withAuthReturn(paths.verifyOtp, location.search);
      if (!registrationDraft.save(fields, revision, reuse ? undefined : false)) return;
      if (reuse) {
        await navigate(verifyPath);
        return;
      }
      registrationDraft.deferResend(Date.now() + 60_000, revision);
      await sendRegistrationOtp(http, fields.email, controller.signal);
      if (!active.current || controller.signal.aborted || session.read().revision !== revision) return;
      if (registrationDraft.save(fields, revision, true)) await navigate(verifyPath);
    } catch (failure) {
      if (!active.current || controller.signal.aborted || session.read().revision !== revision) return;
      const message = failure instanceof ApiError ? failure.message : 'Chưa gửi được mã OTP. Bạn thử lại nhé.';
      setError(failure instanceof ApiError && failure.outcomeUnknown ? 'Chưa xác nhận đã gửi mã OTP. Kiểm tra email trước khi gửi lại. Tài khoản chưa được tạo.' : message);
    } finally { pending.current = false; request.current = null; }
  };
  return <div ref={root} className={`${authStyles.page} ${styles.page}`}>
    <div className="signup-intro" data-ce-enter="">
      <span className="auth-eyebrow">ĐĂNG KÝ TÀI KHOẢN</span>
      <h1>Tạo tài khoản</h1>
      <p><em>Lưu kết quả để tiếp tục tìm hiểu.</em></p>
    </div>
    <form data-ce-enter="" className="signup-form" noValidate aria-busy={isSubmitting} onSubmit={event => {
      if (pending.current || leaving) { event.preventDefault(); return; }
      pending.current = true;
      void handleSubmit(sendOtp, () => { pending.current = false; })(event);
    }}>
      <fieldset disabled={isSubmitting}>
        <legend className="signup-fieldset-label">Thông tin đăng ký</legend>
        <Field label="Họ và tên" id="signup-fullname" autoComplete="name" placeholder="Nguyễn Hoàng Nam" error={errors.fullname?.message} control={control} name="fullname" />
        <Field label="Email" id="signup-email" type="email" inputMode="email" autoComplete="email" placeholder="ban@example.com" error={errors.email?.message} control={control} name="email" />
        <Field label="Ngày sinh" id="signup-yob" type="date" autoComplete="bday" error={errors.yob?.message} control={control} name="yob" />
        <Field label="Số điện thoại" id="signup-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0901234567" error={errors.phone?.message} control={control} name="phone" />
        <div className="field">
          <label htmlFor="signup-password">Tạo mật khẩu</label>
          <div className="signup-password-input">
            <AuthInput id="signup-password" type={visible ? 'text' : 'password'} autoComplete="new-password" placeholder="Tối thiểu 8 ký tự" aria-invalid={!!errors.password} aria-describedby="signup-password-description" control={control} name="password" />
            <Button htmlType="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? 'Ẩn' : 'Hiện'}</Button>
          </div>
          <span id="signup-password-description" className={errors.password ? 'field-error' : 'field-hint'}>{errors.password?.message ?? 'Từ 8 đến 72 ký tự.'}</span>
        </div>
      </fieldset>
      {error && <p className="signup-error" role="alert">{error}</p>}
      <p className="field-hint">
        Dữ liệu đăng ký chỉ dùng để lưu kết quả Holland, gợi ý nghề và tư vấn hướng nghiệp (không gửi tên, tuổi, địa chỉ sang AI). Học sinh dưới 18 tuổi nên có sự đồng ý của phụ huynh và có thể xóa tài khoản bất kỳ lúc nào trong Cài đặt.
      </p>
      <Button className="btn btn-primary signup-submit" htmlType="submit" disabled={isSubmitting || leaving}>{isSubmitting ? 'Đang gửi OTP…' : 'Tiếp tục'}</Button>
    </form>
    <p className="signup-login">Đã có tài khoản? <Link to={withAuthReturn(paths.login, location.search)}>Đăng nhập</Link></p>
  </div>;
}
