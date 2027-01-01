<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ProcessRefundRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'refund_method' => ['required', 'string', 'max:100'],
            'transaction_reference' => [
                'required',
                'string',
                'max:255',
            ],
        ];
    }
}