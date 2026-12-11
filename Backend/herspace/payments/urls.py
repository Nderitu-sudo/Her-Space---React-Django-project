
from django.contrib import admin
from django.urls import path
from payments import views
from .views import (
    TicketPaymentView,
    DonationPaymentView,
    mpesa_callback,
)

urlpatterns = [
    path('admin/', admin.site.urls),
    



    #Mpesa URLs
    
    path("callback/", views.mpesa_callback, name="mpesa_callback"),
    path("ticket/", TicketPaymentView.as_view(), name="ticket-payment"),
    path("donation/", DonationPaymentView.as_view(), name="donation-payment"),
    
]