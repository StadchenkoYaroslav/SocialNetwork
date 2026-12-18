from ..models import Friendship

def add_friend_request(user, another_user):
    Friendship.objects.get_or_create(
        from_user = user,
        to_user = another_user,
        defaults={"status": "pending"}
    )
    return {}

def ignore_recommendation(user, another_user):
    Friendship.objects.get_or_create(
        from_user = user,
        to_user = another_user,
        defaults={"status": "ignored"}
    )
    return {}

def accept_friend_request(user, another_user):
    friendship = Friendship.objects.filter(from_user = another_user, to_user = user).first()
    if friendship:
        friendship.status = "accepted"
        friendship.save()
        return {}
    return {}

def delete_friendship(user, another_user):
    friendship = Friendship.objects.filter(from_user = another_user, to_user = user).first()
    if not friendship: 
        friendship = Friendship.objects.filter(from_user = user, to_user = another_user).first()

    if friendship:
        friendship.delete()
        return {}
        
    return {}


def cancel_friend_request(user, another_user):
    friendship = Friendship.objects.filter(
        from_user=user,
        to_user=another_user,
        status="pending"
    ).first()

    if friendship:
        friendship.delete()
        return {}

    return {}


def reject_friend_request(user, another_user):
    friendship = Friendship.objects.filter(
        from_user=another_user,
        to_user=user,
        status="pending"
    ).first()

    if friendship:
        friendship.delete()
        return {}

    return {}