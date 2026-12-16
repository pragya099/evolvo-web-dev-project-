import { Link } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { useToast } from "../context/toast";
import { deleteNotification, fetchNotifications, markAllNotificationsRead, markNotificationRead } from "../services/api";
import { formatDate } from "../utils/format";
import { EmptyState, ErrorState, ListSkeleton } from "./ui/States";
import { PageHeader } from "./ui/Misc";

const changed = () => window.dispatchEvent(new Event("evolvo:notifications-changed"));

export default function Notifications() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => fetchNotifications({ limit: 50 }), []);
  const list = data?.notifications || [];

  const run = async (action) => {
    try {
      await action();
      changed();
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="page narrow">
      <PageHeader
        eyebrow="Account"
        title="Notifications"
        subtitle={data ? `${data.unreadCount} unread` : ""}
        actions={data?.unreadCount > 0 && <button type="button" className="btn btn-outline btn-sm" onClick={() => run(markAllNotificationsRead)}>Mark all as read</button>}
      />

      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <ListSkeleton /> : list.length === 0 ? (
        <EmptyState icon="🔔" title="You’re all caught up" message="Order updates and resale activity will appear here." />
      ) : (
        <ul className="notice-list">
          {list.map((n) => (
            <li key={n._id} className={n.isRead ? "" : "unread"}>
              <div>
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <small className="muted">{formatDate(n.createdAt, true)}</small>
              </div>
              <div className="btn-row">
                {n.link && <Link className="btn btn-ghost btn-sm" to={n.link} onClick={() => !n.isRead && run(() => markNotificationRead(n._id))}>View</Link>}
                {!n.isRead && <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(() => markNotificationRead(n._id))}>Mark read</button>}
                <button type="button" className="btn btn-ghost btn-sm" aria-label="Delete notification" onClick={() => run(() => deleteNotification(n._id))}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
