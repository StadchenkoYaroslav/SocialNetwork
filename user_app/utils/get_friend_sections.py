from ..models import Friendship, User


def get_friend_requests(user):
    requests = User.objects.filter(
        sent_friendships__to_user=user, 
        sent_friendships__status="pending"
    )
    return requests

def get_friends(user):
    sent_friends_ids = user.sent_friendships.filter(status='accepted').values_list("to_user_id", flat=True)
    received_friends_ids = user.received_friendships.filter(status='accepted').values_list("from_user_id", flat=True)
    
    friends_ids = list(sent_friends_ids) + list(received_friends_ids)
    friends = User.objects.filter(id__in=friends_ids)
    return friends

def get_friend_recommendations(user):
    sent_busy_ids = user.sent_friendships.values_list("to_user_id", flat = True)
    received_busy_ids = user.received_friendships.values_list("from_user_id", flat = True)

    busy_ids = list(sent_busy_ids) + list(received_busy_ids) + [user.id]
    recommendations = User.objects.exclude(id__in= busy_ids)
    return recommendations


def get_friend_status(user, other_user):
    if user == other_user:
        return "self"
    
    friendship = Friendship.objects.filter(from_user = other_user, to_user = user).first()
    if not friendship: 
        friendship = Friendship.objects.filter(from_user = user, to_user = other_user).first()
        
    if not friendship or friendship.status == "ignored":
        return "recommendation"
    
    if friendship.status == "accepted":
        return "friend"

    if friendship.status == "pending":
        if friendship.from_user == user:
            return "outgoing_request"
        else:
            return "incoming_request"
