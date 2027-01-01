<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ProductIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category' => [
                'sometimes',
                'required',
                'string',
                'exists:categories,slug',
            ],
            'search' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],
            'min_price' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0',
            ],
            'max_price' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0',
                'gte:min_price',
            ],
            'per_page' => [
                'sometimes',
                'integer',
                'min:1',
                'max:50',
            ],
        ];
    }
}