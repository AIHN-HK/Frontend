import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, Input } from 'antd';
import { changePassword, useAuth } from '@/modules/auth';
import { useHttpClient } from '@/shared/api/api-context';
import { ApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/session/session';
import { AsyncState } from '@/shared/ui/AsyncState';
import { usePageEntrance } from '@/shared/ui/ce/usePageEntrance';
import { paths } from '@/routes/paths';
import { AvatarEditor, ProfileEditor, deleteAccount, useProfileQuery } from '@/modules/profile';
import './settings.css';
import styles from './SettingsPage.module.css';

function clearUserDrafts(userId: number | undefined) {
  if (userId === undefined) return;
  const prefixes = [
    `aihn.advisor.draft.v1.${userId}.`,
    `aihn.assessment.boolean.v1.${userId}`,
    `aihn.assessment.start.v1.${userId}`,
    `aihn.profile.draft.v1.${userId}`,
  ];
  for (const storage of [window.sessionStorage, window.localStorage]) {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (key && prefixes.some((prefix) => key === prefix || key.startsWith(prefix))) {
          toRemove.push(key);
        }
      }
      for (const key of toRemove) storage.removeItem(key);
    } catch {
      /* Ignore browser storage restrictions during account cleanup. */
    }
  }
}

export function SettingsPage() {
  const profile = useProfileQuery();
  const current = useSession();
  const auth = useAuth();
  const http = useHttpClient();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const [changePasswordSuccess, setChangePasswordSuccess] = useState<string | null>(null);
  const root = usePageEntrance(profile.data ? profile.data.email : 'loading');

  const submitChangePassword = async () => {
    if (changingPassword) return;
    setChangePasswordError(null);
    setChangePasswordSuccess(null);
    if (!currentPassword) {
      setChangePasswordError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 72) {
      setChangePasswordError('Mật khẩu mới cần từ 8 đến 72 ký tự.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setChangePasswordError('Hai mật khẩu mới chưa khớp.');
      return;
    }
    if (currentPassword === newPassword) {
      setChangePasswordError('Mật khẩu mới phải khác mật khẩu hiện tại.');
      return;
    }
    setChangingPassword(true);
    const revisionBefore = auth.revision;
    try {
      const rotated = await changePassword(http, {
        currentPassword,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      if (rotated) {
        auth.applyTokens(revisionBefore, rotated);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setChangePasswordSuccess('Đổi mật khẩu thành công.');
    } catch (error) {
      setChangePasswordError(
        error instanceof ApiError
          ? error.message
          : 'Chưa đổi được mật khẩu. Kiểm tra lại thông tin và thử lại.',
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const removeAccount = async () => {
    if (!password.trim() || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    const ownerId = auth.user?.id;
    try {
      await deleteAccount(http, password);
      clearUserDrafts(ownerId);
      await navigate(paths.home, { replace: true });
      auth.clearLocalSession();
    } catch (error) {
      setDeleteError(
        error instanceof ApiError
          ? error.message
          : 'Chưa xóa được tài khoản. Kiểm tra lại mật khẩu và thử lại.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const openPasswordReset = async () => {
    if (resettingPassword) return;
    setResettingPassword(true);
    try {
      await auth.logout();
    } catch {
      /* Proceed to forgot-password even if server revocation could not be confirmed. */
    } finally {
      setResettingPassword(false);
    }
    await navigate(paths.forgotPassword, { replace: true });
  };

  return (
    <div ref={root} className={`${styles.page} settings-page`}>
      <header>
        <h1>Cài đặt tài khoản</h1>
        <p>Quản lý ảnh đại diện, thông tin cá nhân và bảo mật tài khoản của bạn.</p>
      </header>

      {current.user && (
        <AvatarEditor
          key={`avatar:${current.user.id}:${current.revision}`}
          scope={{ ownerId: current.user.id, revision: current.revision }}
        />
      )}

      {profile.data && current.user ? (
        <div data-ce-enter="">
          <ProfileEditor
            key={`${current.user.id}:${current.revision}`}
            profile={profile.data}
            query={profile}
            scope={{ ownerId: current.user.id, revision: current.revision }}
          />
        </div>
      ) : profile.isError ? (
        <AsyncState
          state="error"
          title="Chưa tải được thông tin cá nhân."
          description="Thử tải lại để chỉnh sửa thông tin tài khoản."
          action={<Button onClick={() => void profile.refetch()}>Thử lại</Button>}
        />
      ) : (
        <AsyncState state="loading" title="Đang tải thông tin cá nhân…" />
      )}

      <section data-ce-enter="">
        <h2>Đổi mật khẩu</h2>
        <p>Nhập mật khẩu hiện tại và hai lần mật khẩu mới (từ 8 đến 72 ký tự).</p>
        <form
          className={styles.passwordForm}
          onSubmit={(event) => {
            event.preventDefault();
            void submitChangePassword();
          }}
        >
          <label>
            Mật khẩu hiện tại
            <Input.Password
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              disabled={changingPassword || deleting}
            />
          </label>
          <label>
            Mật khẩu mới
            <Input.Password
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="Từ 8 đến 72 ký tự"
              disabled={changingPassword || deleting}
            />
          </label>
          <label>
            Nhập lại mật khẩu mới
            <Input.Password
              value={confirmNewPassword}
              onChange={(event) => setConfirmNewPassword(event.target.value)}
              autoComplete="new-password"
              disabled={changingPassword || deleting}
            />
          </label>
          {changePasswordError && <p role="alert">{changePasswordError}</p>}
          {changePasswordSuccess && (
            <p role="status" className={styles.passwordSuccess}>
              {changePasswordSuccess}
            </p>
          )}
          <div className={styles.passwordActions}>
            <Button
              type="primary"
              htmlType="submit"
              disabled={
                changingPassword ||
                deleting ||
                !currentPassword ||
                !newPassword ||
                !confirmNewPassword
              }
            >
              {changingPassword ? 'Đang đổi mật khẩu…' : 'Cập nhật mật khẩu'}
            </Button>
          </div>
        </form>
      </section>

      <section data-ce-enter="">
        <h2>Bảo mật và dữ liệu</h2>
        <p>
          Kết quả trắc nghiệm Holland và lịch sử trò chuyện được lưu trong suốt thời gian bạn sử dụng tài khoản. Lịch sử hội thoại AI không hoạt động tự động xóa sau 180 ngày; hệ thống không gửi họ tên, email, ngày sinh, số điện thoại hay địa chỉ tới dịch vụ AI.
        </p>
        <div>
          <Button
            className="btn btn-secondary"
            disabled={resettingPassword || deleting}
            onClick={() => void openPasswordReset()}
          >
            {resettingPassword ? 'Đang chuyển tới Quên mật khẩu…' : 'Đăng xuất để đặt lại mật khẩu'}
          </Button>
        </div>
        <div className={styles.deleteBox}>
          {!confirmOpen ? (
            <Button
              danger
              onClick={() => {
                setConfirmOpen(true);
                setDeleteError(null);
              }}
            >
              Xóa tài khoản và toàn bộ dữ liệu
            </Button>
          ) : (
            <form
              className={styles.deleteForm}
              onSubmit={(event) => {
                event.preventDefault();
                void removeAccount();
              }}
            >
              <p role="note">
                Thao tác này xóa vĩnh viễn tài khoản, kết quả bài làm và toàn bộ hội thoại tư vấn của bạn.
              </p>
              <label>
                Nhập mật khẩu hiện tại để xác nhận
                <Input.Password
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  disabled={deleting}
                />
              </label>
              {deleteError && <p role="alert">{deleteError}</p>}
              <div className={styles.deleteActions}>
                <Button danger htmlType="submit" disabled={deleting || !password.trim()}>
                  {deleting ? 'Đang xóa…' : 'Xác nhận xóa vĩnh viễn'}
                </Button>
                <Button
                  htmlType="button"
                  disabled={deleting}
                  onClick={() => {
                    setConfirmOpen(false);
                    setPassword('');
                    setDeleteError(null);
                  }}
                >
                  Hủy
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
